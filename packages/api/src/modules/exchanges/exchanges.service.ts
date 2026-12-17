import { TRPCError } from "@trpc/server";
import {
  exchanges,
  exchangeItems,
  products,
  productImages,
  categories,
  campuses,
  notifications,
  payments,
  paymentEvidence,
  users,
  eq,
  or,
  and,
  ilike,
  desc,
  sql,
  type EstudDatabase,
} from "@estud/db";
import { recordAuditLog } from "../../core/audit";
import { resolveRealAdminId, resolveRealStudentId } from "../../core/admin-resolver";
import {
  ACTIVITY_DISMISS_ACTIONS,
  dismissActivityIds,
  getDismissedActivityIds,
  isExchangePending,
} from "../../core/activity-retention";
import { cloudinary } from "../../core/cloudinary";
import { calculateCustomFee, getPlatformSettings } from "../../core/fee-engine";
import { createTxsureCheckoutSession } from "../../core/txsure";
import { verifyTransferCodeAndAmount } from "../../core/transfer-verifier";
import { FinanceService } from "../finance/finance.service";
import type { z } from "zod";
import type {
  proposeExchangeSchema,
  respondExchangeSchema,
  submitExchangeFeeSchema,
  initiateExchangeFeeCheckoutSchema,
  adminListExchangesFilterSchema,
  adminModerateExchangeSchema,
} from "./exchanges.schema";

export interface ProposeMobileExchangeInput {
  requestedProductId: string;
  offeredProductId?: string;
  offeredItemTitle?: string;
  offeredItemCondition?: "NEW" | "LIKE_NEW" | "GOOD" | "FAIR";
  offeredItemEstimatedValue?: number;
  offeredItemImageUrl?: string;
  campus?: string;
  notes?: string;
  requesterId?: string;
  requesterName?: string;
}

export class ExchangesService {
  constructor(private db: EstudDatabase) {}

  async propose(requesterId: string, input: z.infer<typeof proposeExchangeSchema>) {
    const offeredProduct = await this.db.query.products.findFirst({
      where: eq(products.id, input.offeredProductId),
    });

    const requestedProduct = await this.db.query.products.findFirst({
      where: eq(products.id, input.requestedProductId),
    });

    if (!offeredProduct || !requestedProduct) {
      throw new TRPCError({ code: "NOT_FOUND", message: "One or both products not found." });
    }

    if (offeredProduct.sellerId !== requesterId) {
      throw new TRPCError({ code: "FORBIDDEN", message: "You can only offer items you own." });
    }

    if (!requestedProduct.isExchangeEligible) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "The requested item is not open for exchange.",
      });
    }

    const exchangeNumber = `EST-EX-${Date.now().toString(36).toUpperCase()}`;

    const offeredVal = Number(offeredProduct.approvedItemValue || offeredProduct.proposedPrice);
    const requestedVal = Number(requestedProduct.approvedItemValue || requestedProduct.proposedPrice);
    const cashDiff = requestedVal - offeredVal;

    const [proposal] = await this.db
      .insert(exchanges)
      .values({
        exchangeNumber,
        requesterId,
        receiverId: requestedProduct.sellerId,
        offeredProductId: offeredProduct.id,
        requestedProductId: requestedProduct.id,
        offeredItemApprovedValue: offeredVal.toFixed(2),
        requestedItemApprovedValue: requestedVal.toFixed(2),
        cashDifference: Math.abs(cashDiff).toFixed(2),
        cashPayerId: cashDiff > 0 ? requesterId : cashDiff < 0 ? requestedProduct.sellerId : null,
        status: "PROPOSED",
      })
      .returning();

    await this.db.insert(exchangeItems).values([
      {
        exchangeId: proposal.id,
        productId: offeredProduct.id,
        role: "OFFERED",
        agreedValue: offeredVal.toFixed(2),
      },
      {
        exchangeId: proposal.id,
        productId: requestedProduct.id,
        role: "REQUESTED",
        agreedValue: requestedVal.toFixed(2),
      },
    ]);

    await recordAuditLog({
      db: this.db,
      actorId: requesterId,
      action: "EXCHANGE_PROPOSED",
      targetType: "order",
      targetId: proposal.id,
      metadata: { cashDiff, offeredVal, requestedVal },
    });

    return proposal;
  }

  /**
   * Mobile: Propose an exchange/barter directly from the mobile app.
   * Creates offered product in PENDING_VALUATION if custom-entered and queues exchange in PROPOSED
   * so Admin sees it immediately in Admin -> Marketplace -> Exchanges for activation.
   */
  async proposeMobile(input: ProposeMobileExchangeInput) {
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    // 1. Resolve authenticated requester student user strictly
    const requesterId = input.requesterId;
    const existingUser = requesterId
      ? await this.db.query.users.findFirst({ where: eq(users.id, requesterId) })
      : null;

    if (!requesterId || !existingUser) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Please sign in with your student account to propose an exchange.",
      });
    }

    // 2. Resolve requested product strictly
    if (!input.requestedProductId || !UUID_REGEX.test(input.requestedProductId)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "A valid product ID is required to propose an exchange.",
      });
    }

    const requestedProduct = await this.db.query.products.findFirst({
      where: eq(products.id, input.requestedProductId),
    });

    if (!requestedProduct) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Requested product not found." });
    }

    if (requestedProduct.status !== "APPROVED") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "The requested item is not currently available for exchange.",
      });
    }

    if (!requestedProduct.isExchangeEligible) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "The requested item is not open for exchange.",
      });
    }

    if (requestedProduct.sellerId === requesterId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "You cannot propose an exchange for your own listing.",
      });
    }

    // 3. Resolve or create offered product (requires Admin activation)
    let offeredProduct =
      input.offeredProductId && UUID_REGEX.test(input.offeredProductId)
        ? await this.db.query.products.findFirst({
            where: eq(products.id, input.offeredProductId),
          })
        : null;

    if (!offeredProduct) {
      const category = await this.db.query.categories.findFirst();
      if (!category) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "No category found in database." });
      }

      let campusId: string | undefined;
      let institutionId: string | undefined;
      if (input.campus) {
        const campusMatch = await this.db.query.campuses.findFirst({
          where: ilike(campuses.name, `%${input.campus.split("(")[0].trim()}%`),
        });
        if (campusMatch) {
          campusId = campusMatch.id;
          institutionId = campusMatch.institutionId;
        }
      }

      const estValue = Math.max(10, Number(input.offeredItemEstimatedValue || 1000));
      const [createdOffer] = await this.db
        .insert(products)
        .values({
          sellerId: requesterId,
          categoryId: category.id,
          title: (input.offeredItemTitle || "Student Trade Item").trim(),
          description:
            input.notes?.trim() ||
            `Mobile Barter Offer for "${requestedProduct.title}" submitted by ${input.requesterName || "Student"}`,
          condition: input.offeredItemCondition || "GOOD",
          proposedPrice: estValue.toFixed(2),
          approvedItemValue: estValue.toFixed(2),
          status: "PENDING_VALUATION",
          campusId,
          institutionId,
          isExchangeEligible: true,
        })
        .returning();

      let offerImg =
        input.offeredItemImageUrl?.trim() ||
        "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205485/estud/products/epqmnjm8x3mmsx90yx6f.jpg";

      if (offerImg.startsWith("data:") || offerImg.length > 500) {
        try {
          const uploadRes = await cloudinary.uploader.upload(offerImg, {
            folder: "estud/products",
            transformation: [{ width: 1000, crop: "limit", quality: "auto" }],
          });
          offerImg = uploadRes.secure_url;
        } catch {
          offerImg =
            "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205485/estud/products/epqmnjm8x3mmsx90yx6f.jpg";
        }
      }

      await this.db.insert(productImages).values({
        productId: createdOffer.id,
        imageUrl: offerImg,
        isPrimary: true,
        displayOrder: 0,
      });

      offeredProduct = createdOffer;
    }

    const exchangeNumber = `EST-EX-${Date.now().toString(36).toUpperCase()}`;
    const offeredVal = Number(
      input.offeredItemEstimatedValue ||
        offeredProduct.approvedItemValue ||
        offeredProduct.proposedPrice ||
        0
    );
    const requestedVal = Number(
      requestedProduct.approvedItemValue || requestedProduct.proposedPrice || 0
    );
    const cashDiff = requestedVal - offeredVal;

    const [proposal] = await this.db
      .insert(exchanges)
      .values({
        exchangeNumber,
        requesterId,
        receiverId: requestedProduct.sellerId,
        offeredProductId: offeredProduct.id,
        requestedProductId: requestedProduct.id,
        offeredItemApprovedValue: offeredVal.toFixed(2),
        requestedItemApprovedValue: requestedVal.toFixed(2),
        cashDifference: Math.abs(cashDiff).toFixed(2),
        cashPayerId: cashDiff > 0 ? requesterId : cashDiff < 0 ? requestedProduct.sellerId : null,
        status: "PROPOSED",
      })
      .returning();

    await this.db.insert(exchangeItems).values([
      {
        exchangeId: proposal.id,
        productId: offeredProduct.id,
        role: "OFFERED",
        agreedValue: offeredVal.toFixed(2),
      },
      {
        exchangeId: proposal.id,
        productId: requestedProduct.id,
        role: "REQUESTED",
        agreedValue: requestedVal.toFixed(2),
      },
    ]);

    try {
      await this.db.insert(notifications).values({
        userId: requesterId,
        title: "Exchange Proposal Queued for Admin Activation",
        body: `Your swap offer (${offeredProduct.title} ↔ ${requestedProduct.title}) is pending Admin review and activation.`,
        type: "EXCHANGE",
        data: { exchangeId: proposal.id, exchangeNumber },
      });
    } catch {
      // Non-fatal
    }

    await recordAuditLog({
      db: this.db,
      actorId: requesterId,
      action: "MOBILE_EXCHANGE_PROPOSED",
      targetType: "order",
      targetId: proposal.id,
      metadata: {
        exchangeNumber,
        offeredTitle: offeredProduct.title,
        requestedTitle: requestedProduct.title,
        cashDiff,
      },
    });

    return {
      ...proposal,
      offeredProduct,
      requestedProduct,
    };
  }

  async listMobileExchanges(requesterId?: string) {
    let resolvedId = requesterId;
    if (resolvedId) {
      const existing = await this.db.query.users.findFirst({
        where: eq(users.id, resolvedId),
      });
      if (!existing) resolvedId = undefined;
    }

    if (!resolvedId) {
      const fallback =
        (await this.db.query.users.findFirst({
          where: or(
            ilike(users.email, "%muradbzuneh%"),
            ilike(users.email, "%student%"),
            ilike(users.name, "%Murad%")
          ),
        })) || (await this.db.query.users.findFirst());
      resolvedId = fallback?.id;
    }

    if (!resolvedId) return [];

    const [rows, dismissedIds] = await Promise.all([
      this.db.query.exchanges.findMany({
        where: or(
          eq(exchanges.requesterId, resolvedId),
          eq(exchanges.receiverId, resolvedId)
        ),
        limit: 100,
        orderBy: [desc(exchanges.createdAt)],
        with: {
          offeredProduct: { with: { images: true, campus: true } },
          requestedProduct: { with: { images: true, campus: true } },
          requester: { with: { profile: true } },
          receiver: { with: { profile: true } },
        },
      }),
      getDismissedActivityIds(this.db, resolvedId, ACTIVITY_DISMISS_ACTIONS.EXCHANGE),
    ]);

    return rows.filter((r) => !dismissedIds.has(r.id));
  }

  async respond(receiverId: string, input: z.infer<typeof respondExchangeSchema>) {
    const exchange = await this.db.query.exchanges.findFirst({
      where: eq(exchanges.id, input.exchangeId),
    });

    if (!exchange) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Exchange not found." });
    }

    if (exchange.receiverId !== receiverId) {
      throw new TRPCError({ code: "FORBIDDEN", message: "Only the receiver can respond." });
    }

    if (exchange.status !== "PROPOSED") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "This exchange proposal has already been responded to.",
      });
    }

    const newStatus = input.accept ? "ACCEPTED" : "REJECTED";

    await this.db
      .update(exchanges)
      .set({ status: newStatus, updatedAt: new Date() })
      .where(eq(exchanges.id, exchange.id));

    await recordAuditLog({
      db: this.db,
      actorId: receiverId,
      action: input.accept ? "EXCHANGE_ACCEPTED_BY_RECEIVER" : "EXCHANGE_REJECTED_BY_RECEIVER",
      targetType: "order",
      targetId: exchange.id,
      metadata: { newStatus },
    });

    return { status: newStatus };
  }

  async listMyExchanges(userId: string) {
    const [rows, dismissedIds] = await Promise.all([
      this.db.query.exchanges.findMany({
        where: or(
          eq(exchanges.requesterId, userId),
          eq(exchanges.receiverId, userId)
        ),
        orderBy: [desc(exchanges.createdAt)],
        with: {
          offeredProduct: { with: { images: true } },
          requestedProduct: { with: { images: true } },
        },
      }),
      getDismissedActivityIds(this.db, userId, ACTIVITY_DISMISS_ACTIONS.EXCHANGE),
    ]);
    return rows.filter((r) => !dismissedIds.has(r.id));
  }

  async deleteMyExchange(userId: string | undefined, exchangeId: string) {
    const resolvedId = await resolveRealStudentId(this.db, userId);
    const exchange = await this.db.query.exchanges.findFirst({
      where: and(
        eq(exchanges.id, exchangeId),
        or(eq(exchanges.requesterId, resolvedId), eq(exchanges.receiverId, resolvedId))
      ),
    });

    if (!exchange) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Exchange proposal not found." });
    }

    if (isExchangePending(exchange.status)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Pending or active exchange proposals cannot be deleted.",
      });
    }

    await dismissActivityIds(
      this.db,
      resolvedId,
      ACTIVITY_DISMISS_ACTIONS.EXCHANGE,
      "order",
      [exchange.id]
    );
    return { success: true, id: exchange.id };
  }

  async clearNonPendingExchanges(userId?: string) {
    const resolvedId = await resolveRealStudentId(this.db, userId);
    const [rows, dismissedIds] = await Promise.all([
      this.db.query.exchanges.findMany({
        where: or(
          eq(exchanges.requesterId, resolvedId),
          eq(exchanges.receiverId, resolvedId)
        ),
        columns: { id: true, status: true },
      }),
      getDismissedActivityIds(this.db, resolvedId, ACTIVITY_DISMISS_ACTIONS.EXCHANGE),
    ]);

    const targets = rows
      .filter((r) => !dismissedIds.has(r.id) && !isExchangePending(r.status))
      .map((r) => r.id);

    const deletedCount = await dismissActivityIds(
      this.db,
      resolvedId,
      ACTIVITY_DISMISS_ACTIONS.EXCHANGE,
      "order",
      targets
    );
    return { success: true, deletedCount };
  }

  async adminList(input: z.infer<typeof adminListExchangesFilterSchema>) {
    try {
      const conditions = [];

      if (input.status !== "ALL") {
        conditions.push(eq(exchanges.status, input.status as any));
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
      const offset = (input.page - 1) * input.pageSize;

      const [items, totalRes] = await Promise.all([
        this.db.query.exchanges.findMany({
          where: whereClause,
          limit: input.pageSize,
          offset,
          orderBy: [desc(exchanges.createdAt)],
          with: {
            requester: { with: { profile: true } },
            receiver: { with: { profile: true } },
            offeredProduct: { with: { images: true } },
            requestedProduct: { with: { images: true } },
          },
        }),
        this.db
          .select({ count: sql<number>`count(*)::int` })
          .from(exchanges)
          .where(whereClause),
      ]);

      const total = totalRes[0]?.count ?? 0;

      return {
        items,
        total,
        page: input.page,
        pageSize: input.pageSize,
        totalPages: Math.ceil(total / input.pageSize),
      };
    } catch (err) {
      console.warn("Fallback for exchanges.adminList:", err);
      return {
        items: [],
        total: 0,
        page: input.page,
        pageSize: input.pageSize,
        totalPages: 1,
      };
    }
  }

  async adminModerate(adminId: string, input: z.infer<typeof adminModerateExchangeSchema>) {
    const resolvedAdminId = await resolveRealAdminId(this.db, adminId);
    const exchange = await this.db.query.exchanges.findFirst({
      where: eq(exchanges.id, input.exchangeId),
    });

    if (!exchange) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Exchange proposal not found." });
    }

    const settings = await getPlatformSettings(this.db);
    const feeType = input.feeType ?? exchange.feeType ?? settings.exchangeFeeType;
    const feeValue =
      input.feeValue !== undefined
        ? input.feeValue
        : Number(exchange.feeValue || settings.exchangeFeeValue || 0);

    const baseValue = Math.max(
      Number(exchange.offeredItemApprovedValue || 0),
      Number(exchange.requestedItemApprovedValue || 0)
    );
    const feeCalc = calculateCustomFee(baseValue, feeType, feeValue);

    // If Admin approves/accepts an exchange that has a custom fee > 0, move to PAYMENT_PENDING unless already FEE_CONFIRMED
    const nextStatus =
      input.status === "ACCEPTED" && feeCalc.feeAmount > 0
        ? "PAYMENT_PENDING"
        : input.status;

    const [updated] = await this.db
      .update(exchanges)
      .set({
        status: nextStatus,
        feeType: feeCalc.feeType,
        feeValue: feeCalc.feeValue.toFixed(2),
        estudFee: feeCalc.feeAmount.toFixed(2),
        adminNotes: input.notes ?? exchange.adminNotes,
        updatedAt: new Date(),
      })
      .where(eq(exchanges.id, input.exchangeId))
      .returning();

    // When exchange is accepted or fee confirmed with 0 fee, do not bypass posting fee for offered product unless fee settled
    if (nextStatus === "ACCEPTED" || nextStatus === "FEE_CONFIRMED") {
      await this.db
        .update(products)
        .set({
          status: feeCalc.feeAmount > 0 ? "ACCEPTED_AWAITING_FEE" : "APPROVED",
          postingFeeType: feeCalc.feeType,
          postingFeeValue: feeCalc.feeValue.toFixed(2),
          commissionAmount: feeCalc.feeAmount.toFixed(2),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(products.id, exchange.offeredProductId),
            eq(products.status, "PENDING_VALUATION")
          )
        );
    }

    await recordAuditLog({
      db: this.db,
      actorId: resolvedAdminId,
      action: `EXCHANGE_MODERATED_${nextStatus}`,
      targetType: "order",
      targetId: input.exchangeId,
      metadata: {
        newStatus: nextStatus,
        feeType: feeCalc.feeType,
        feeValue: feeCalc.feeValue,
        estudFee: feeCalc.feeAmount,
        notes: input.notes,
      },
    });

    return updated;
  }

  async submitExchangeFeeProof(
    userId: string,
    input: z.infer<typeof submitExchangeFeeSchema>
  ) {
    const resolvedUserId = await resolveRealStudentId(this.db, userId);
    const exchange = await this.db.query.exchanges.findFirst({
      where: eq(exchanges.id, input.exchangeId),
    });

    if (!exchange) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Exchange not found." });
    }

    if (exchange.requesterId !== resolvedUserId && exchange.receiverId !== resolvedUserId) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "You are not a party to this exchange.",
      });
    }

    if (exchange.status !== "ACCEPTED" && exchange.status !== "PAYMENT_PENDING") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Exchange must be accepted before submitting the exchange fee.",
      });
    }

    const settings = await getPlatformSettings(this.db);
    const amountDue = Number(exchange.estudFee || 0);
    const paymentReference = `EST-EXF-${Date.now().toString(36).toUpperCase()}`;
    const receivingAccount =
      input.channel === "TELEBIRR"
        ? settings.telebirrAccount
        : settings.cbeAccount;

    const transferVerification = await verifyTransferCodeAndAmount(this.db, {
      channel: input.channel,
      bankTransactionReference: input.bankTransactionReference,
      expectedAmount: amountDue,
      receivingAccount,
    });

    const [payment] = await this.db
      .insert(payments)
      .values({
        exchangeId: exchange.id,
        payerId: resolvedUserId,
        purpose: "EXCHANGE_FEE",
        provider: input.channel === "CHAPA" ? "CHAPA" : "MANUAL_RECEIPT",
        paymentReference,
        amount: amountDue.toFixed(2),
        channel: input.channel,
        status: "SUBMITTED",
        receivingAccountNumber: receivingAccount,
      })
      .returning();

    await this.db.insert(paymentEvidence).values({
      paymentId: payment.id,
      uploaderId: resolvedUserId,
      bankTransactionReference: input.bankTransactionReference.trim(),
      senderAccountOrPhone: input.senderAccountOrPhone || "Exchange Fee Payer",
      screenshotUrl:
        input.screenshotUrl ||
        "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205488/estud/products/d0oj33bk0mas5z7m8kws.jpg",
      notes: input.notes || `Exchange fee for ${exchange.exchangeNumber}`,
      verificationStatus: "PENDING",
    });

    await recordAuditLog({
      db: this.db,
      actorId: resolvedUserId,
      action: "EXCHANGE_FEE_SUBMITTED",
      targetType: "payment",
      targetId: payment.id,
      metadata: { exchangeId: exchange.id, amountDue, channel: input.channel },
    });

    let autoVerified = false;
    if (transferVerification.verified) {
      const finance = new FinanceService(this.db);
      await finance.settleVerifiedPayment(payment.id, "auto-transfer-verify", {
        transactionRef: input.bankTransactionReference.trim(),
        receiptUrl: input.screenshotUrl || undefined,
        gatewayMetadata: {
          method: transferVerification.method,
          verifiedAmount: transferVerification.verifiedAmount,
        },
      });
      autoVerified = true;
    }

    return { success: true, payment, autoVerified };
  }

  async initiateExchangeFeeCheckout(
    userId: string,
    input: z.infer<typeof initiateExchangeFeeCheckoutSchema>
  ) {
    const resolvedUserId = await resolveRealStudentId(this.db, userId);
    const exchange = await this.db.query.exchanges.findFirst({
      where: eq(exchanges.id, input.exchangeId),
    });

    if (!exchange) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Exchange not found." });
    }

    if (exchange.requesterId !== resolvedUserId && exchange.receiverId !== resolvedUserId) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "You are not a party to this exchange.",
      });
    }

    if (exchange.status !== "ACCEPTED" && exchange.status !== "PAYMENT_PENDING") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Exchange must be accepted before paying the exchange fee.",
      });
    }

    const amountDue = Number(exchange.estudFee || 0);
    if (amountDue <= 0) {
      await this.db
        .update(exchanges)
        .set({ status: "FEE_CONFIRMED", updatedAt: new Date() })
        .where(eq(exchanges.id, exchange.id));
      return {
        success: true,
        checkoutUrl: null,
        amountDue: 0,
        confirmedImmediately: true,
      };
    }

    const paymentReference = `EST-EXF-${Date.now().toString(36).toUpperCase()}`;
    const [payment] = await this.db
      .insert(payments)
      .values({
        exchangeId: exchange.id,
        payerId: resolvedUserId,
        purpose: "EXCHANGE_FEE",
        provider: "TXSURE",
        paymentReference,
        amount: amountDue.toFixed(2),
        channel: "TXSURE",
        status: "PENDING",
        receivingAccountNumber: "TXSure Gateway",
      })
      .returning();

    let session;
    try {
      session = await createTxsureCheckoutSession({
        db: this.db,
        userId: resolvedUserId,
        amount: amountDue,
        paymentId: payment.id,
        paymentReference,
        purpose: "EXCHANGE_FEE",
        entityId: exchange.id,
        returnPath: input.returnPath || "/activity",
        webBaseUrl: input.webBaseUrl,
        metadata: {
          exchangeId: exchange.id,
          exchangeNumber: exchange.exchangeNumber,
        },
      });
    } catch (err) {
      await this.db
        .update(payments)
        .set({ status: "REJECTED", updatedAt: new Date() })
        .where(eq(payments.id, payment.id));
      throw err;
    }

    const [updatedPayment] = await this.db
      .update(payments)
      .set({
        gatewayCheckoutUrl: session.checkoutUrl,
        gatewayTransactionId: session.id,
        gatewayMetadata: {
          reference: session.reference,
          txsureStatus: session.status,
          expiresAt: session.expiresAt,
        },
        updatedAt: new Date(),
      })
      .where(eq(payments.id, payment.id))
      .returning();

    await recordAuditLog({
      db: this.db,
      actorId: resolvedUserId,
      action: "EXCHANGE_FEE_TXSURE_SESSION_CREATED",
      targetType: "payment",
      targetId: payment.id,
      metadata: {
        exchangeId: exchange.id,
        amountDue,
        txsureSessionId: session.id,
        txsureReference: session.reference,
      },
    });

    return {
      success: true,
      checkoutUrl: session.checkoutUrl,
      txsureSessionId: session.id,
      txsureReference: session.reference,
      payment: updatedPayment,
      amountDue,
      confirmedImmediately: false,
    };
  }
}
