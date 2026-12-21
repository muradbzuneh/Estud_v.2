import { TRPCError } from "@trpc/server";
import {
  payments,
  paymentEvidence,
  orders,
  products,
  exchanges,
  listingApprovals,
  commissionRecords,
  sellerPayouts,
  deliveries,
  orderTimeline,
  notifications,
  platformSettings,
  eq,
  or,
  and,
  inArray,
  desc,
  sql,
  type EstudDatabase,
} from "@estud/db";
import { recordAuditLog } from "../../core/audit";
import { resolveRealAdminId } from "../../core/admin-resolver";
import { getPlatformSettings } from "../../core/fee-engine";
import { verifyTransferCodeAndAmount } from "../../core/transfer-verifier";
import {
  getTxsureBaseUrl,
  txsure,
  isTxsureConfigured,
  mapTxsureBankCodeToChannel,
} from "../../core/txsure";
import type { z } from "zod";
import type {
  submitPaymentEvidenceSchema,
  adminVerifyPaymentSchema,
  adminExecutePayoutSchema,
  adminListPaymentsFilterSchema,
  adminListPayoutsFilterSchema,
  updatePlatformSettingsSchema,
  syncTxsurePaymentSchema,
} from "./finance.schema";

export class FinanceService {
  constructor(private db: EstudDatabase) {}

  async submitEvidence(uploaderId: string, input: z.infer<typeof submitPaymentEvidenceSchema>) {
    const payment = await this.db.query.payments.findFirst({
      where: eq(payments.id, input.paymentId),
    });

    if (!payment) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Payment record not found." });
    }

    // 1. Insert evidence
    const [evidence] = await this.db
      .insert(paymentEvidence)
      .values({
        paymentId: payment.id,
        uploaderId,
        bankTransactionReference: input.bankTransactionReference,
        senderAccountOrPhone: input.senderAccountOrPhone,
        screenshotUrl: input.screenshotUrl,
        notes: input.notes,
        verificationStatus: "PENDING",
      })
      .returning();

    // 2. Set payment to SUBMITTED
    await this.db
      .update(payments)
      .set({
        channel: input.channel,
        status: "SUBMITTED",
      })
      .where(eq(payments.id, payment.id));

    // 3. Set order status to PAYMENT_SUBMITTED
    if (payment.orderId) {
      await this.db
        .update(orders)
        .set({ status: "PAYMENT_SUBMITTED" })
        .where(eq(orders.id, payment.orderId));

      await this.db.insert(orderTimeline).values({
        orderId: payment.orderId,
        status: "PAYMENT_SUBMITTED",
        actorId: uploaderId,
        notes: `Buyer submitted ${input.channel} proof with reference: ${input.bankTransactionReference}`,
      });
    }

    await recordAuditLog({
      db: this.db,
      actorId: uploaderId,
      action: "PAYMENT_EVIDENCE_SUBMITTED",
      targetType: "payment",
      targetId: payment.id,
      metadata: { channel: input.channel, bankTransactionReference: input.bankTransactionReference },
    });

    return evidence;
  }

  async getPlatformSettings() {
    const settings = await getPlatformSettings(this.db);
    return {
      ...settings,
      txsureConfigured: isTxsureConfigured(),
      txsureUrl: getTxsureBaseUrl(),
      verifyEtConfigured: Boolean(
        process.env.VERIFY_API_KEY ||
          process.env.VERIFY_ET_API_KEY ||
          process.env.TRANSFER_VERIFY_API_KEY ||
          process.env.VERIFY_ET_API_URL ||
          process.env.TRANSFER_VERIFY_API_URL
      ),
    };
  }

  async updatePlatformSettings(
    adminId: string,
    input: z.infer<typeof updatePlatformSettingsSchema>
  ) {
    const resolvedAdminId = await resolveRealAdminId(this.db, adminId);

    const [updated] = await this.db
      .insert(platformSettings)
      .values({
        id: "default",
        postingFeeType: input.postingFeeType,
        postingFeeValue: input.postingFeeValue.toFixed(2),
        escrowFeeType: input.escrowFeeType,
        escrowFeeValue: input.escrowFeeValue.toFixed(2),
        exchangeFeeType: input.exchangeFeeType,
        exchangeFeeValue: input.exchangeFeeValue.toFixed(2),
        escrowTimeoutHours: input.escrowTimeoutHours,
        telebirrAccount: input.telebirrAccount.trim(),
        cbeAccount: input.cbeAccount.trim(),
        autoPublishVerifiedSellers: input.autoPublishVerifiedSellers,
        requireKycForAutoPublish: input.requireKycForAutoPublish,
        requireKycForInAppP2P: input.requireKycForInAppP2P,
        ocrAutoVerifyEnabled: input.ocrAutoVerifyEnabled,
        ocrConfidenceThreshold: input.ocrConfidenceThreshold.toFixed(4),
        enabledPaymentProviders: input.enabledPaymentProviders,
        updatedByAdminId: resolvedAdminId,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: platformSettings.id,
        set: {
          postingFeeType: input.postingFeeType,
          postingFeeValue: input.postingFeeValue.toFixed(2),
          escrowFeeType: input.escrowFeeType,
          escrowFeeValue: input.escrowFeeValue.toFixed(2),
          exchangeFeeType: input.exchangeFeeType,
          exchangeFeeValue: input.exchangeFeeValue.toFixed(2),
          escrowTimeoutHours: input.escrowTimeoutHours,
          telebirrAccount: input.telebirrAccount.trim(),
          cbeAccount: input.cbeAccount.trim(),
          autoPublishVerifiedSellers: input.autoPublishVerifiedSellers,
          requireKycForAutoPublish: input.requireKycForAutoPublish,
          requireKycForInAppP2P: input.requireKycForInAppP2P,
          ocrAutoVerifyEnabled: input.ocrAutoVerifyEnabled,
          ocrConfidenceThreshold: input.ocrConfidenceThreshold.toFixed(4),
          enabledPaymentProviders: input.enabledPaymentProviders,
          updatedByAdminId: resolvedAdminId,
          updatedAt: new Date(),
        },
      })
      .returning();

    await recordAuditLog({
      db: this.db,
      actorId: resolvedAdminId,
      action: "PLATFORM_SETTINGS_UPDATED",
      targetType: "system",
      targetId: "default",
      metadata: input,
    });

    return updated;
  }

  async adminVerify(adminId: string, input: z.infer<typeof adminVerifyPaymentSchema>) {
    const resolvedAdminId = await resolveRealAdminId(this.db, adminId);
    if (!input.verified) {
      return this.rejectSubmittedPayment(
        input.paymentId,
        resolvedAdminId,
        input.rejectionReason || "Payment receipt could not be verified."
      );
    }
    return this.settleVerifiedPayment(input.paymentId, resolvedAdminId);
  }

  async resolveGatewayActorId(actorId: string | null): Promise<string | null> {
    if (
      !actorId ||
      actorId === "txsure-webhook" ||
      actorId === "txsure-sync" ||
      actorId === "auto-transfer-verify"
    ) {
      return null;
    }
    return resolveRealAdminId(this.db, actorId);
  }

  async rejectSubmittedPayment(
    paymentId: string,
    actorId: string | null,
    reason: string,
    gatewayDetails?: {
      gatewayTransactionId?: string;
      gatewayMetadata?: Record<string, unknown>;
    }
  ) {
    const payment = await this.db.query.payments.findFirst({
      where: eq(payments.id, paymentId),
      with: { order: true, product: true, exchange: true },
    });

    if (!payment) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Payment record not found." });
    }

    if (payment.status === "REJECTED") {
      return { status: "REJECTED", reason, alreadyRejected: true };
    }

    const resolvedAdminId = await this.resolveGatewayActorId(actorId);
    const mergedMeta = {
      ...((payment.gatewayMetadata as Record<string, unknown>) || {}),
      ...(gatewayDetails?.gatewayMetadata || {}),
    };

    await this.db
      .update(payments)
      .set({
        status: "REJECTED",
        gatewayTransactionId: gatewayDetails?.gatewayTransactionId || payment.gatewayTransactionId,
        gatewayMetadata: Object.keys(mergedMeta).length > 0 ? mergedMeta : payment.gatewayMetadata,
        updatedAt: new Date(),
      })
      .where(eq(payments.id, payment.id));

    await this.db
      .update(paymentEvidence)
      .set({
        verificationStatus: "REJECTED",
        verifiedByAdminId: resolvedAdminId,
        verifiedAt: new Date(),
        rejectionReason: reason,
      })
      .where(eq(paymentEvidence.paymentId, payment.id));

    if (payment.purpose === "LISTING_POST_FEE" && payment.product) {
      await this.db
        .update(products)
        .set({ status: "ACCEPTED_AWAITING_FEE", updatedAt: new Date() })
        .where(eq(products.id, payment.product.id));

      try {
        await this.db.insert(notifications).values({
          userId: payment.product.sellerId,
          title: "Posting Fee Receipt Declined",
          body: `Your posting fee proof for "${payment.product.title}" was declined: ${reason}. Please try again.`,
          type: "PAYMENT",
          data: { productId: payment.product.id, status: "ACCEPTED_AWAITING_FEE", reason },
        });
      } catch {}
    } else if (payment.purpose === "EXCHANGE_FEE" && payment.exchange) {
      await this.db
        .update(exchanges)
        .set({ status: "PAYMENT_PENDING", updatedAt: new Date() })
        .where(eq(exchanges.id, payment.exchange.id));
    } else if (payment.order) {
      await this.db
        .update(orders)
        .set({
          status: "CANCELLED",
          rejectionReason: reason,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, payment.order.id));

      await this.db.insert(orderTimeline).values({
        orderId: payment.order.id,
        status: "CANCELLED",
        actorId: resolvedAdminId,
        notes: `Payment rejected: ${reason}`,
      });

      try {
        await this.db.insert(notifications).values({
          userId: payment.order.buyerId,
          title: "Payment Rejected",
          body: `Order ${payment.order.orderNumber} payment was declined: ${reason}`,
          type: "PAYMENT",
          data: { orderId: payment.order.id, status: "REJECTED", reason },
        });
      } catch {}
    }

    await recordAuditLog({
      db: this.db,
      actorId: resolvedAdminId ?? undefined,
      action: "PAYMENT_REJECTED",
      targetType: "payment",
      targetId: payment.id,
      metadata: {
        purpose: payment.purpose,
        productId: payment.product?.id,
        orderId: payment.order?.id,
        reason,
        source: actorId || "admin",
      },
    });

    return { status: "REJECTED", reason };
  }

  async settleVerifiedPayment(
    paymentId: string,
    actorId: string | null,
    gatewayDetails?: {
      bankCode?: string | null;
      transactionRef?: string | null;
      receiptUrl?: string | null;
      gatewayTransactionId?: string | null;
      gatewayMetadata?: Record<string, unknown>;
    }
  ) {
    const payment = await this.db.query.payments.findFirst({
      where: eq(payments.id, paymentId),
      with: { order: true, product: true, exchange: true },
    });

    if (!payment) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Payment record not found." });
    }

    if (payment.status === "VERIFIED") {
      return { status: "VERIFIED", alreadyVerified: true };
    }

    const resolvedAdminId = await this.resolveGatewayActorId(actorId);
    const resolvedChannel = gatewayDetails?.bankCode
      ? mapTxsureBankCodeToChannel(gatewayDetails.bankCode)
      : payment.channel;
    const mergedMeta = {
      ...((payment.gatewayMetadata as Record<string, unknown>) || {}),
      ...(gatewayDetails?.gatewayMetadata || {}),
    };

    // 1. Confirm payment
    await this.db
      .update(payments)
      .set({
        status: "VERIFIED",
        channel: resolvedChannel,
        gatewayTransactionId: gatewayDetails?.gatewayTransactionId || payment.gatewayTransactionId,
        gatewayMetadata: Object.keys(mergedMeta).length > 0 ? mergedMeta : payment.gatewayMetadata,
        confirmedByAdminId: resolvedAdminId,
        confirmedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(payments.id, payment.id));

    const existingEvidence = await this.db.query.paymentEvidence.findFirst({
      where: eq(paymentEvidence.paymentId, payment.id),
    });

    if (existingEvidence) {
      await this.db
        .update(paymentEvidence)
        .set({
          verificationStatus: "VERIFIED",
          verifiedByAdminId: resolvedAdminId,
          verifiedAt: new Date(),
        })
        .where(eq(paymentEvidence.paymentId, payment.id));
    } else if (gatewayDetails?.transactionRef || gatewayDetails?.receiptUrl) {
      const uploaderId =
        payment.payerId || payment.order?.buyerId || payment.product?.sellerId || payment.exchange?.requesterId;
      if (uploaderId) {
        await this.db.insert(paymentEvidence).values({
          paymentId: payment.id,
          uploaderId,
          bankTransactionReference: gatewayDetails.transactionRef || payment.paymentReference,
          senderAccountOrPhone: "TXSure Gateway",
          screenshotUrl: gatewayDetails.receiptUrl || "",
          notes: "Verified via TXSure Payment Gateway",
          verificationStatus: "VERIFIED",
          verifiedByAdminId: resolvedAdminId,
          verifiedAt: new Date(),
          verificationMethod: "TXSURE",
        });
      }
    }

    // 2A. Seller Listing Posting Fee -> Earn fee & publish product (if admin already approved or legacy awaiting-fee flow)
    if (payment.purpose === "LISTING_POST_FEE" && payment.product) {
      await this.db.insert(commissionRecords).values({
        productId: payment.product.id,
        feeSource: "LISTING_POST_FEE",
        feeType: payment.product.postingFeeType,
        itemApprovedValue: payment.product.approvedItemValue || payment.product.proposedPrice,
        commissionRate: payment.product.commissionRate,
        commissionEarned: payment.amount,
        status: "EARNED",
      });

      const existingApproval = await this.db.query.listingApprovals.findFirst({
        where: and(
          eq(listingApprovals.productId, payment.product.id),
          eq(listingApprovals.status, "APPROVED")
        ),
      });

      const shouldPublishImmediately =
        Boolean(existingApproval) ||
        payment.product.status === "ACCEPTED_AWAITING_FEE" ||
        payment.product.status === "FEE_SUBMITTED";

      if (shouldPublishImmediately) {
        await this.db
          .update(products)
          .set({
            status: "APPROVED",
            postingFeePaidAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(products.id, payment.product.id));

        if (!existingApproval) {
          const approvalAdminId = resolvedAdminId || (await resolveRealAdminId(this.db, ""));
          await this.db.insert(listingApprovals).values({
            productId: payment.product.id,
            adminId: approvalAdminId,
            status: "APPROVED",
            feedbackMessage: resolvedAdminId
              ? "Posting fee verified. Listing published live to marketplace."
              : "Posting fee verified via TXSure. Listing published live to marketplace.",
          });
        }

        try {
          await this.db.insert(notifications).values({
            userId: payment.product.sellerId,
            title: "Posting Fee Verified • Item Live!",
            body: `"${payment.product.title}" is now published live on the Bekise marketplace.`,
            type: "LISTING",
            data: { productId: payment.product.id, status: "APPROVED" },
          });
        } catch {}

        await recordAuditLog({
          db: this.db,
          actorId: resolvedAdminId ?? undefined,
          action: "POSTING_FEE_VERIFIED_AND_PUBLISHED",
          targetType: "product",
          targetId: payment.product.id,
          metadata: { paymentId: payment.id, amount: payment.amount, source: actorId || "admin" },
        });

        return { status: "VERIFIED", publishedProductId: payment.product.id };
      }

      // Payment confirmed first while listing is still awaiting admin review
      await this.db
        .update(products)
        .set({
          postingFeePaidAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(products.id, payment.product.id));

      try {
        await this.db.insert(notifications).values({
          userId: payment.product.sellerId,
          title: "Posting Fee Paid • Under Admin Review",
          body: `Your fee payment for "${payment.product.title}" is confirmed. Your item will go live once Admin approves it.`,
          type: "LISTING",
          data: { productId: payment.product.id, status: payment.product.status },
        });
      } catch {}

      await recordAuditLog({
        db: this.db,
        actorId: resolvedAdminId ?? undefined,
        action: "POSTING_FEE_VERIFIED_AWAITING_ADMIN",
        targetType: "product",
        targetId: payment.product.id,
        metadata: { paymentId: payment.id, amount: payment.amount, source: actorId || "admin" },
      });

      return { status: "VERIFIED", pendingAdminApproval: true };
    }

    // 2B. Exchange Fee -> Earn fee & confirm exchange
    if (payment.purpose === "EXCHANGE_FEE" && payment.exchange) {
      await this.db.insert(commissionRecords).values({
        exchangeId: payment.exchange.id,
        feeSource: "EXCHANGE_FEE",
        feeType: payment.exchange.feeType,
        itemApprovedValue: payment.exchange.requestedItemApprovedValue || payment.amount,
        commissionRate: "0.0000",
        commissionEarned: payment.amount,
        status: "EARNED",
      });

      await this.db
        .update(exchanges)
        .set({ status: "FEE_CONFIRMED", updatedAt: new Date() })
        .where(eq(exchanges.id, payment.exchange.id));

      if (payment.exchange.offeredProductId) {
        await this.db
          .update(products)
          .set({ status: "APPROVED", updatedAt: new Date() })
          .where(
            and(
              eq(products.id, payment.exchange.offeredProductId),
              inArray(products.status, ["PENDING_VALUATION", "ACCEPTED_AWAITING_FEE"])
            )
          );
      }

      await recordAuditLog({
        db: this.db,
        actorId: resolvedAdminId ?? undefined,
        action: "EXCHANGE_FEE_VERIFIED",
        targetType: "payment",
        targetId: payment.id,
        metadata: { exchangeId: payment.exchange.id, amount: payment.amount, source: actorId || "admin" },
      });

      return { status: "VERIFIED" };
    }

    // 2C. Optional In-App P2P Escrow Order -> Accrue customized fee & unlock handover PIN
    if (payment.order) {
      if (Number(payment.order.commissionAmount || 0) > 0) {
        await this.db.insert(commissionRecords).values({
          orderId: payment.order.id,
          feeSource: "ORDER_ESCROW",
          feeType: payment.order.feeType,
          itemApprovedValue: payment.order.itemValue,
          commissionRate: payment.order.commissionRate,
          commissionEarned: payment.order.commissionAmount,
          status: "ACCRUED",
        });
      }

      await this.db
        .update(orders)
        .set({ status: "IN_DELIVERY", updatedAt: new Date() })
        .where(eq(orders.id, payment.order.id));

      if (payment.order.productId) {
        await this.db
          .update(products)
          .set({ status: "SOLD", updatedAt: new Date() })
          .where(eq(products.id, payment.order.productId));
      }

      const existingDelivery = await this.db.query.deliveries.findFirst({
        where: eq(deliveries.orderId, payment.order.id),
      });

      const handoverPin =
        existingDelivery?.recipientHandoverCode ||
        Math.floor(1000 + Math.random() * 9000).toString();

      if (!existingDelivery) {
        const trackingNumber = `EST-DEL-${Date.now().toString(36).toUpperCase()}`;
        await this.db.insert(deliveries).values({
          orderId: payment.order.id,
          trackingNumber,
          status: "SCHEDULED",
          recipientHandoverCode: handoverPin,
        });
      }

      await this.db.insert(orderTimeline).values({
        orderId: payment.order.id,
        status: "IN_DELIVERY",
        actorId: resolvedAdminId,
        notes: resolvedAdminId
          ? "Payment confirmed by admin. Pickup code unlocked."
          : "Payment approved via TXSure. Pickup code unlocked.",
      });

      try {
        await this.db.insert(notifications).values({
          userId: payment.order.buyerId,
          title: "Payment Verified • Pickup Code Unlocked",
          body: `Order ${payment.order.orderNumber} verified! Your pickup code is ${handoverPin}.`,
          type: "PAYMENT",
          data: { orderId: payment.order.id, status: "VERIFIED", handoverPin },
        });
      } catch {}

      await recordAuditLog({
        db: this.db,
        actorId: resolvedAdminId ?? undefined,
        action: "PAYMENT_VERIFIED",
        targetType: "payment",
        targetId: payment.id,
        metadata: { orderId: payment.order.id, amount: payment.amount, source: actorId || "admin" },
      });
    }

    return { status: "VERIFIED" };
  }

  async findPaymentForTxsureEvent(data: Record<string, unknown>) {
    const metadata = (data.metadata as Record<string, unknown>) || {};
    const localPaymentId =
      typeof metadata.paymentId === "string" ? metadata.paymentId : undefined;
    const txsurePaymentId =
      typeof data.paymentId === "string"
        ? data.paymentId
        : typeof data.id === "string"
        ? data.id
        : undefined;

    if (localPaymentId) {
      const byId = await this.db.query.payments.findFirst({
        where: eq(payments.id, localPaymentId),
        with: { order: true, product: true, exchange: true },
      });
      if (byId) return byId;
    }

    if (txsurePaymentId) {
      return this.db.query.payments.findFirst({
        where: eq(payments.gatewayTransactionId, txsurePaymentId),
        with: { order: true, product: true, exchange: true },
      });
    }

    return null;
  }

  async handleTxsureSubmitted(paymentId: string, data: Record<string, unknown>) {
    const payment = await this.db.query.payments.findFirst({
      where: eq(payments.id, paymentId),
      with: { order: true, product: true, exchange: true },
    });

    if (!payment) return null;
    if (payment.status === "VERIFIED") return payment;

    const bankCode = typeof data.bankCode === "string" ? data.bankCode : null;
    const transactionRef =
      typeof data.transactionRef === "string"
        ? data.transactionRef
        : typeof data.reference === "string"
        ? data.reference
        : payment.paymentReference;
    const receiptUrl = typeof data.receiptUrl === "string" ? data.receiptUrl : "";
    const txsurePaymentId =
      typeof data.paymentId === "string"
        ? data.paymentId
        : typeof data.id === "string"
        ? data.id
        : payment.gatewayTransactionId;

    const mappedChannel = mapTxsureBankCodeToChannel(bankCode);
    const mergedMeta = {
      ...((payment.gatewayMetadata as Record<string, unknown>) || {}),
      txsureStatus: "submitted",
      bankCode,
      transactionRef,
      receiptUrl: receiptUrl || undefined,
    };

    await this.db
      .update(payments)
      .set({
        status: "SUBMITTED",
        channel: mappedChannel,
        gatewayTransactionId: txsurePaymentId || payment.gatewayTransactionId,
        gatewayMetadata: mergedMeta,
        updatedAt: new Date(),
      })
      .where(eq(payments.id, payment.id));

    const existingEvidence = await this.db.query.paymentEvidence.findFirst({
      where: eq(paymentEvidence.paymentId, payment.id),
    });

    const uploaderId =
      payment.payerId || payment.order?.buyerId || payment.product?.sellerId || payment.exchange?.requesterId;

    if (!existingEvidence && uploaderId) {
      await this.db.insert(paymentEvidence).values({
        paymentId: payment.id,
        uploaderId,
        bankTransactionReference: transactionRef,
        senderAccountOrPhone: bankCode ? `TXSure (${bankCode})` : "TXSure Checkout",
        screenshotUrl: receiptUrl || "",
        notes: "Submitted via TXSure hosted checkout",
        verificationStatus: "PENDING",
        verificationMethod: "TXSURE",
      });
    }

    if (payment.order && payment.order.status === "PAYMENT_PENDING") {
      await this.db
        .update(orders)
        .set({ status: "PAYMENT_SUBMITTED", updatedAt: new Date() })
        .where(eq(orders.id, payment.order.id));
      await this.db.insert(orderTimeline).values({
        orderId: payment.order.id,
        status: "PAYMENT_SUBMITTED",
        actorId: uploaderId ?? null,
        notes: `Buyer submitted payment proof via TXSure (${transactionRef}). Awaiting verification.`,
      });
    } else if (payment.purpose === "LISTING_POST_FEE" && payment.product?.status === "ACCEPTED_AWAITING_FEE") {
      await this.db
        .update(products)
        .set({ status: "FEE_SUBMITTED", updatedAt: new Date() })
        .where(eq(products.id, payment.product.id));
    }

    return payment;
  }

  async handleTxsureExpiredOrCanceled(paymentId: string, status: "expired" | "canceled") {
    const payment = await this.db.query.payments.findFirst({
      where: eq(payments.id, paymentId),
      with: { order: true },
    });
    if (!payment || payment.status === "VERIFIED" || payment.status === "REJECTED") {
      return;
    }

    await this.db
      .update(payments)
      .set({
        status: "REJECTED",
        gatewayMetadata: {
          ...((payment.gatewayMetadata as Record<string, unknown>) || {}),
          txsureStatus: status,
        },
        updatedAt: new Date(),
      })
      .where(eq(payments.id, payment.id));

    if (payment.order && payment.order.status === "PAYMENT_PENDING") {
      await this.db
        .update(orders)
        .set({
          status: "CANCELLED",
          cancellationReason: `TXSure checkout session ${status}`,
          cancelledAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(orders.id, payment.order.id));
    }
  }

  async syncTxsurePayment(input: z.infer<typeof syncTxsurePaymentSchema>) {
    const cleanSessionId =
      input.sessionId && !input.sessionId.includes("{") && !input.sessionId.includes("}")
        ? input.sessionId.trim()
        : undefined;

    if (!input.paymentId && !cleanSessionId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Provide paymentId or sessionId to check TXSure status.",
      });
    }

    let payment = await this.db.query.payments.findFirst({
      where: input.paymentId
        ? eq(payments.id, input.paymentId)
        : or(
            eq(payments.gatewayTransactionId, cleanSessionId!),
            eq(payments.paymentReference, cleanSessionId!)
          ),
      with: { order: true, product: true, exchange: true },
    });

    let retrievedSession: Awaited<ReturnType<typeof txsure.checkout.sessions.retrieve>> | null =
      null;

    // Fallback: if local payment wasn't matched directly, retrieve TXSure session to read metadata.paymentId
    if (!payment && cleanSessionId && isTxsureConfigured()) {
      try {
        retrievedSession = await txsure.checkout.sessions.retrieve(cleanSessionId);
        const metaPaymentId = retrievedSession.metadata?.paymentId;
        if (metaPaymentId) {
          payment = await this.db.query.payments.findFirst({
            where: eq(payments.id, metaPaymentId),
            with: { order: true, product: true, exchange: true },
          });
        }
      } catch (err) {
        console.warn("[FinanceService] TXSure fallback retrieve failed:", err);
      }
    }

    if (!payment) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Payment record not found." });
    }

    const lookupId = cleanSessionId || payment.gatewayTransactionId;
    let sessionError: string | null = null;

    if (lookupId && isTxsureConfigured()) {
      try {
        const session =
          retrievedSession && retrievedSession.id === lookupId
            ? retrievedSession
            : await txsure.checkout.sessions.retrieve(lookupId);
        retrievedSession = session;

        const payloadData = {
          paymentId: session.id,
          reference: session.reference,
          bankCode: session.bankCode,
          transactionRef: session.transactionRef,
          receiptUrl: session.receiptUrl || session.screenshotUrl,
          reason: session.rejectionReason,
          metadata: session.metadata,
        };

        if (session.status === "submitted") {
          await this.handleTxsureSubmitted(payment.id, payloadData);
          if (session.transactionRef) {
            try {
              const existingEv = await this.db.query.paymentEvidence.findFirst({
                where: eq(paymentEvidence.paymentId, payment.id),
              });
              const verification = await verifyTransferCodeAndAmount(this.db, {
                channel: session.bankCode || payment.channel,
                bankTransactionReference: session.transactionRef,
                expectedAmount: Number(payment.amount),
                excludeEvidenceId: existingEv?.id,
              });
              if (verification.verified) {
                await this.settleVerifiedPayment(payment.id, "auto-transfer-verify", {
                  bankCode: session.bankCode,
                  transactionRef: session.transactionRef || session.reference,
                  receiptUrl: session.receiptUrl || session.screenshotUrl,
                  gatewayTransactionId: session.id,
                  gatewayMetadata: {
                    txsureStatus: "submitted_auto_verified",
                    reference: session.reference,
                    method: verification.method,
                  },
                });
              }
            } catch (verifyErr) {
              console.warn("[FinanceService] TXSure transfer auto-verify skipped:", verifyErr);
            }
          }
        } else if (session.status === "approved") {
          await this.settleVerifiedPayment(payment.id, "txsure-sync", {
            bankCode: session.bankCode,
            transactionRef: session.transactionRef || session.reference,
            receiptUrl: session.receiptUrl || session.screenshotUrl,
            gatewayTransactionId: session.id,
            gatewayMetadata: { txsureStatus: "approved", reference: session.reference },
          });
        } else if (session.status === "rejected") {
          await this.rejectSubmittedPayment(
            payment.id,
            "txsure-sync",
            session.rejectionReason || "Payment rejected in TXSure.",
            {
              gatewayTransactionId: session.id,
              gatewayMetadata: { txsureStatus: "rejected", reference: session.reference },
            }
          );
        } else if (session.status === "expired" || session.status === "canceled") {
          await this.handleTxsureExpiredOrCanceled(payment.id, session.status);
        }
      } catch (err) {
        sessionError = err instanceof Error ? err.message : "Could not reach TXSure gateway.";
        console.warn("[FinanceService] TXSure session retrieve warning:", sessionError);
      }
    }

    const [enriched, settings] = await Promise.all([
      this.db.query.payments.findFirst({
        where: eq(payments.id, payment.id),
        with: {
          order: {
            with: {
              delivery: true,
              product: { with: { images: true, campus: true } },
              seller: { columns: { id: true, name: true, phoneNumber: true } },
            },
          },
          product: {
            with: {
              images: true,
              campus: true,
              seller: { columns: { id: true, name: true, phoneNumber: true } },
            },
          },
          exchange: {
            with: {
              offeredProduct: { with: { images: true } },
              requestedProduct: { with: { images: true, campus: true } },
            },
          },
        },
      }),
      getPlatformSettings(this.db),
    ]);

    const current = enriched || payment;
    const meta = (current.gatewayMetadata as Record<string, unknown> | null) || {};
    const txsureStatus =
      retrievedSession?.status ||
      (typeof meta.txsureStatus === "string" ? meta.txsureStatus : undefined) ||
      (current.status === "VERIFIED"
        ? "approved"
        : current.status === "SUBMITTED"
        ? "submitted"
        : current.status === "REJECTED"
        ? "rejected"
        : "awaiting_submission");

    const title =
      enriched?.order?.product?.title ||
      enriched?.product?.title ||
      enriched?.exchange?.requestedProduct?.title ||
      "Bekise Marketplace Payment";

    const imageUrl =
      enriched?.order?.product?.images?.[0]?.imageUrl ||
      enriched?.product?.images?.[0]?.imageUrl ||
      enriched?.exchange?.requestedProduct?.images?.[0]?.imageUrl ||
      null;

    const campusName =
      enriched?.order?.product?.campus?.name ||
      enriched?.product?.campus?.name ||
      enriched?.exchange?.requestedProduct?.campus?.name ||
      "Campus Hub";

    return {
      paymentId: current.id,
      localStatus: current.status,
      txsureStatus,
      txsureReference:
        retrievedSession?.reference ||
        (typeof meta.reference === "string" ? meta.reference : null),
      txsureSessionId: retrievedSession?.id || current.gatewayTransactionId || lookupId || null,
      reference:
        retrievedSession?.reference ||
        (typeof meta.reference === "string" ? meta.reference : null),
      checkoutUrl: retrievedSession?.checkoutUrl || current.gatewayCheckoutUrl || null,
      paymentReference: current.paymentReference,
      amount: Number(current.amount || 0),
      currency: "ETB",
      purpose: current.purpose,
      bankCode: retrievedSession?.bankCode || (typeof meta.bankCode === "string" ? meta.bankCode : null),
      transactionRef:
        retrievedSession?.transactionRef ||
        (typeof meta.transactionRef === "string" ? meta.transactionRef : null),
      rejectionReason:
        retrievedSession?.rejectionReason ||
        (typeof meta.reason === "string" ? meta.reason : null),
      createdAt: current.createdAt,
      expiresAt:
        retrievedSession?.expiresAt ||
        (typeof meta.expiresAt === "string" ? meta.expiresAt : null),
      orderId: current.orderId,
      productId: current.productId || enriched?.order?.productId || null,
      exchangeId: current.exchangeId,
      orderNumber: enriched?.order?.orderNumber || null,
      orderStatus: enriched?.order?.status || null,
      handoverPin:
        current.status === "VERIFIED"
          ? enriched?.order?.delivery?.recipientHandoverCode || null
          : null,
      productStatus: enriched?.product?.status || null,
      exchangeNumber: enriched?.exchange?.exchangeNumber || null,
      exchangeStatus: enriched?.exchange?.status || null,
      title,
      imageUrl,
      campusName,
      sellerName:
        enriched?.order?.seller?.name || enriched?.product?.seller?.name || "Bekise Seller",
      sessionError,
      supportContact: {
        email: "support@bekise.et",
        telegram: "@BekiseSupport",
        telebirrSupport: settings.telebirrAccount,
        cbeSupport: settings.cbeAccount,
      },
    };
  }

  async adminExecutePayout(adminId: string, input: z.infer<typeof adminExecutePayoutSchema>) {
    const order = await this.db.query.orders.findFirst({
      where: eq(orders.id, input.orderId),
    });

    if (!order) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
    }

    if (order.status !== "COMPLETED" && order.status !== "DELIVERED") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Payout can only be executed for delivered orders.",
      });
    }

    const payoutReference = `EST-PO-${Date.now().toString(36).toUpperCase()}`;

    // 1. Issue payout record for 100% of approved item value
    const [payout] = await this.db
      .insert(sellerPayouts)
      .values({
        orderId: order.id,
        sellerId: order.sellerId,
        payoutReference,
        payableAmount: order.itemValue, // 100% item value without deductions
        payoutChannel: input.payoutChannel,
        sellerAccountNumber: input.sellerAccountNumber,
        sellerAccountName: input.sellerAccountName,
        status: "COMPLETED",
        processedByAdminId: adminId,
        payoutProofUrl: input.payoutProofUrl,
        notes: input.notes,
        processedAt: new Date(),
      })
      .returning();

    // 2. Earn commission
    await this.db
      .update(commissionRecords)
      .set({ status: "EARNED" })
      .where(eq(commissionRecords.orderId, order.id));

    // 3. Complete order
    await this.db
      .update(orders)
      .set({
        status: "COMPLETED",
        completedAt: new Date(),
      })
      .where(eq(orders.id, order.id));

    await recordAuditLog({
      db: this.db,
      actorId: adminId,
      action: "SELLER_PAYOUT_COMPLETED",
      targetType: "payout",
      targetId: payout.id,
      metadata: { payableAmount: order.itemValue, sellerId: order.sellerId },
    });

    return payout;
  }

  async getFinancialSummary() {
    const [pendingPayments, pendingPayouts, earnedFeesRes] = await Promise.all([
      this.db.query.payments.findMany({
        where: eq(payments.status, "SUBMITTED"),
        with: { evidence: true, order: true, product: true, exchange: true, payer: true },
        orderBy: [desc(payments.createdAt)],
      }),
      this.db.query.orders.findMany({
        where: eq(orders.status, "DELIVERED"),
        with: {
          seller: { with: { profile: true } },
          product: true,
        },
      }),
      this.db
        .select({
          totalEarned: sql<string>`coalesce(sum(${commissionRecords.commissionEarned}::numeric), 0)`,
          postingEarned: sql<string>`coalesce(sum(${commissionRecords.commissionEarned}::numeric) filter (where ${commissionRecords.feeSource} = 'LISTING_POST_FEE'), 0)`,
          escrowEarned: sql<string>`coalesce(sum(${commissionRecords.commissionEarned}::numeric) filter (where ${commissionRecords.feeSource} = 'ORDER_ESCROW'), 0)`,
        })
        .from(commissionRecords)
        .where(eq(commissionRecords.status, "EARNED")),
    ]);

    return {
      pendingPayments,
      pendingPayouts,
      revenue: {
        totalEarned: Number(earnedFeesRes[0]?.totalEarned ?? 0),
        postingEarned: Number(earnedFeesRes[0]?.postingEarned ?? 0),
        escrowEarned: Number(earnedFeesRes[0]?.escrowEarned ?? 0),
      },
    };
  }

  async adminListPayments(input: z.infer<typeof adminListPaymentsFilterSchema>) {
    const conditions = [];

    if (input.status !== "ALL") {
      conditions.push(eq(payments.status, input.status as any));
    }
    if (input.purpose !== "ALL") {
      conditions.push(eq(payments.purpose, input.purpose as any));
    }
    if (input.channel) {
      conditions.push(eq(payments.channel, input.channel));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (input.page - 1) * input.pageSize;

    const [items, totalRes] = await Promise.all([
      this.db.query.payments.findMany({
        where: whereClause,
        limit: input.pageSize,
        offset,
        orderBy: [desc(payments.createdAt)],
        with: {
          evidence: true,
          payer: { with: { profile: true } },
          product: {
            with: {
              seller: { with: { profile: true } },
            },
          },
          exchange: true,
          order: {
            with: {
              buyer: { with: { profile: true } },
              seller: { with: { profile: true } },
              product: true,
            },
          },
        },
      }),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(payments)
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
  }

  async adminListPayouts(input: z.infer<typeof adminListPayoutsFilterSchema>) {
    const conditions = [];

    if (input.status !== "ALL") {
      conditions.push(eq(sellerPayouts.status, input.status as any));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (input.page - 1) * input.pageSize;

    const [items, totalRes] = await Promise.all([
      this.db.query.sellerPayouts.findMany({
        where: whereClause,
        limit: input.pageSize,
        offset,
        orderBy: [desc(sellerPayouts.createdAt)],
        with: {
          seller: { with: { profile: true } },
          order: {
            with: {
              product: true,
              buyer: { with: { profile: true } },
            },
          },
        },
      }),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(sellerPayouts)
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
  }
}
