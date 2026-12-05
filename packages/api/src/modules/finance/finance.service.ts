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
  and,
  desc,
  sql,
  type EstudDatabase,
} from "@estud/db";
import { recordAuditLog } from "../../core/audit";
import { resolveRealAdminId } from "../../core/admin-resolver";
import { getPlatformSettings } from "../../core/fee-engine";
import type { z } from "zod";
import type {
  submitPaymentEvidenceSchema,
  adminVerifyPaymentSchema,
  adminExecutePayoutSchema,
  adminListPaymentsFilterSchema,
  adminListPayoutsFilterSchema,
  updatePlatformSettingsSchema,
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
    return getPlatformSettings(this.db);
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
    const payment = await this.db.query.payments.findFirst({
      where: eq(payments.id, input.paymentId),
      with: { order: true, product: true, exchange: true },
    });

    if (!payment) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Payment record not found." });
    }

    if (!input.verified) {
      const reason = input.rejectionReason || "Payment receipt could not be verified.";

      await this.db
        .update(payments)
        .set({ status: "REJECTED", updatedAt: new Date() })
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
            body: `Your posting fee proof for "${payment.product.title}" was declined: ${reason}. Please re-submit a valid receipt.`,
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
          notes: `Payment rejected by admin: ${reason}`,
        });

        try {
          await this.db.insert(notifications).values({
            userId: payment.order.buyerId,
            title: "Payment Rejected by Admin",
            body: `Order ${payment.order.orderNumber} payment was declined: ${reason}`,
            type: "PAYMENT",
            data: { orderId: payment.order.id, status: "REJECTED", reason },
          });
        } catch {}
      }

      await recordAuditLog({
        db: this.db,
        actorId: resolvedAdminId,
        action: "PAYMENT_REJECTED",
        targetType: "payment",
        targetId: payment.id,
        metadata: {
          purpose: payment.purpose,
          productId: payment.product?.id,
          orderId: payment.order?.id,
          reason,
        },
      });

      return { status: "REJECTED", reason };
    }

    // 1. Confirm payment
    await this.db
      .update(payments)
      .set({
        status: "VERIFIED",
        confirmedByAdminId: resolvedAdminId,
        confirmedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(payments.id, payment.id));

    await this.db
      .update(paymentEvidence)
      .set({
        verificationStatus: "VERIFIED",
        verifiedByAdminId: resolvedAdminId,
        verifiedAt: new Date(),
      })
      .where(eq(paymentEvidence.paymentId, payment.id));

    // 2A. Seller Listing Posting Fee -> Earn fee & publish product to Marketplace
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

      await this.db
        .update(products)
        .set({
          status: "APPROVED",
          postingFeePaidAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(products.id, payment.product.id));

      await this.db.insert(listingApprovals).values({
        productId: payment.product.id,
        adminId: resolvedAdminId,
        status: "APPROVED",
        feedbackMessage: "Posting fee verified. Listing published live to marketplace.",
      });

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
        actorId: resolvedAdminId,
        action: "POSTING_FEE_VERIFIED_AND_PUBLISHED",
        targetType: "product",
        targetId: payment.product.id,
        metadata: { paymentId: payment.id, amount: payment.amount },
      });

      return { status: "VERIFIED", publishedProductId: payment.product.id };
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

      await recordAuditLog({
        db: this.db,
        actorId: resolvedAdminId,
        action: "EXCHANGE_FEE_VERIFIED",
        targetType: "payment",
        targetId: payment.id,
        metadata: { exchangeId: payment.exchange.id, amount: payment.amount },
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

      const trackingNumber = `EST-DEL-${Date.now().toString(36).toUpperCase()}`;
      const handoverPin = Math.floor(1000 + Math.random() * 9000).toString();

      await this.db.insert(deliveries).values({
        orderId: payment.order.id,
        trackingNumber,
        status: "SCHEDULED",
        recipientHandoverCode: handoverPin,
      });

      await this.db.insert(orderTimeline).values({
        orderId: payment.order.id,
        status: "IN_DELIVERY",
        actorId: resolvedAdminId,
        notes: "Escrow payment confirmed by admin. Handover PIN unlocked.",
      });

      try {
        await this.db.insert(notifications).values({
          userId: payment.order.buyerId,
          title: "Escrow Verified • PIN Unlocked",
          body: `Order ${payment.order.orderNumber} verified! Your handover PIN is ${handoverPin}.`,
          type: "PAYMENT",
          data: { orderId: payment.order.id, status: "VERIFIED", handoverPin },
        });
      } catch {}

      await recordAuditLog({
        db: this.db,
        actorId: resolvedAdminId,
        action: "PAYMENT_VERIFIED",
        targetType: "payment",
        targetId: payment.id,
        metadata: { orderId: payment.order.id, amount: payment.amount },
      });
    }

    return { status: "VERIFIED" };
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
