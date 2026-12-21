import { TRPCError } from "@trpc/server";
import {
  orders,
  orderItems,
  orderTimeline,
  products,
  payments,
  paymentEvidence,
  deliveries,
  sellerPayouts,
  userCredentials,
  users,
  notifications,
  eq,
  and,
  inArray,
  desc,
  sql,
  type EstudDatabase,
} from "@estud/db";
import { recordAuditLog } from "../../core/audit";
import { resolveRealAdminId } from "../../core/admin-resolver";
import {
  ACTIVITY_DISMISS_ACTIONS,
  dismissActivityIds,
  getDismissedActivityIds,
  isOrderPending,
} from "../../core/activity-retention";
import { calculateCustomFee, getPlatformSettings } from "../../core/fee-engine";
import { createTxsureCheckoutSession } from "../../core/txsure";
import { verifyTransferCodeAndAmount } from "../../core/transfer-verifier";
import { FinanceService } from "../finance/finance.service";
import type { z } from "zod";
import type {
  createPurchaseRequestSchema,
  checkoutWithEscrowSchema,
  initiateTxsureEscrowSchema,
  confirmP2PHandoverSchema,
  sellerRespondOrderSchema,
  adminListOrdersFilterSchema,
  adminUpdateOrderStatusSchema,
} from "./orders.schema";

export class OrdersService {
  constructor(private db: EstudDatabase) {}

  async createPurchaseRequest(buyerId: string, input: z.infer<typeof createPurchaseRequestSchema>) {
    const product = await this.db.query.products.findFirst({
      where: eq(products.id, input.productId),
    });

    if (!product || product.status !== "APPROVED") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Product is not available for purchase.",
      });
    }

    if (product.sellerId === buyerId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "You cannot purchase your own listing.",
      });
    }

    const existingActiveOrder = await this.db.query.orders.findFirst({
      where: and(
        eq(orders.productId, product.id),
        inArray(orders.status, [
          "PAYMENT_VERIFIED",
          "IN_DELIVERY",
          "DELIVERED",
          "COMPLETED",
        ])
      ),
    });

    if (existingActiveOrder) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "This item already has an active or completed escrow order.",
      });
    }

    const settings = await getPlatformSettings(this.db);
    const itemValue = Number(product.approvedItemValue || product.proposedPrice);
    const escrowFee = calculateCustomFee(
      itemValue,
      settings.escrowFeeType,
      Number(settings.escrowFeeValue)
    );
    const deliveryFee = 0; // Delivery/runner fees are outside Estud's business scope
    const totalAmount = Number((itemValue + escrowFee.feeAmount).toFixed(2));

    const orderNumber = `EST-ORD-${Date.now().toString(36).toUpperCase()}`;

    // 1. Create order
    const [newOrder] = await this.db
      .insert(orders)
      .values({
        orderNumber,
        buyerId,
        sellerId: product.sellerId,
        productId: product.id,
        status: "REQUESTED",
        itemValue: itemValue.toFixed(2),
        feeType: escrowFee.feeType,
        feeValue: escrowFee.feeValue.toFixed(2),
        commissionRate: escrowFee.effectiveRate.toFixed(4),
        commissionAmount: escrowFee.feeAmount.toFixed(2),
        deliveryFee: deliveryFee.toFixed(2),
        totalAmount: totalAmount.toFixed(2),
        termsAcceptedAt: input.termsAccepted ? new Date() : null,
      })
      .returning();

    // 2. Create order item
    await this.db.insert(orderItems).values({
      orderId: newOrder.id,
      productId: product.id,
      quantity: 1,
      unitItemValue: itemValue.toFixed(2),
      unitCommissionAmount: escrowFee.feeAmount.toFixed(2),
      totalPrice: totalAmount.toFixed(2),
    });

    // 3. Record timeline
    await this.db.insert(orderTimeline).values({
      orderId: newOrder.id,
      status: "REQUESTED",
      actorId: buyerId,
      notes: "Buyer initiated optional in-app P2P purchase request.",
    });

    await recordAuditLog({
      db: this.db,
      actorId: buyerId,
      action: "PURCHASE_REQUESTED",
      targetType: "order",
      targetId: newOrder.id,
      metadata: {
        totalAmount,
        itemValue,
        commissionAmount: escrowFee.feeAmount,
        feeType: escrowFee.feeType,
      },
    });

    return newOrder;
  }

  async checkoutWithEscrow(buyerId: string, input: z.infer<typeof checkoutWithEscrowSchema>) {
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!input.productId || !UUID_REGEX.test(input.productId)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "A valid product ID is required for escrow checkout.",
      });
    }

    const product = await this.db.query.products.findFirst({
      where: eq(products.id, input.productId),
    });

    if (!product) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Product not found.",
      });
    }

    if (product.status !== "APPROVED") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "This listing must be approved and available before it can be purchased.",
      });
    }

    if (product.sellerId === buyerId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "You cannot purchase your own listing.",
      });
    }

    const existingActiveOrder = await this.db.query.orders.findFirst({
      where: and(
        eq(orders.productId, product.id),
        inArray(orders.status, [
          "PAYMENT_VERIFIED",
          "IN_DELIVERY",
          "DELIVERED",
          "COMPLETED",
        ])
      ),
    });

    if (existingActiveOrder) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "This item already has an active or completed escrow order.",
      });
    }

    const settings = await getPlatformSettings(this.db);
    const itemValue = Number(product.approvedItemValue || product.proposedPrice || 0);
    const escrowFee = calculateCustomFee(
      itemValue,
      settings.escrowFeeType,
      Number(settings.escrowFeeValue)
    );
    const deliveryFee = 0; // Runner/delivery fees are not part of Estud
    const totalAmount = Number((itemValue + escrowFee.feeAmount).toFixed(2));
    const receivingAccount =
      input.channel === "TELEBIRR"
        ? settings.telebirrAccount
        : settings.cbeAccount;

    const transferVerification = await verifyTransferCodeAndAmount(this.db, {
      channel: input.channel,
      bankTransactionReference: input.bankTransactionReference,
      expectedAmount: totalAmount,
      receivingAccount,
    });

    const orderNumber = `EST-ORD-${Date.now().toString(36).toUpperCase()}`;

    // 2. Create order in PAYMENT_SUBMITTED status
    const [newOrder] = await this.db
      .insert(orders)
      .values({
        orderNumber,
        buyerId,
        sellerId: product.sellerId,
        productId: product.id,
        status: "PAYMENT_SUBMITTED",
        itemValue: itemValue.toFixed(2),
        feeType: escrowFee.feeType,
        feeValue: escrowFee.feeValue.toFixed(2),
        commissionRate: escrowFee.effectiveRate.toFixed(4),
        commissionAmount: escrowFee.feeAmount.toFixed(2),
        deliveryFee: deliveryFee.toFixed(2),
        totalAmount: totalAmount.toFixed(2),
        termsAcceptedAt: input.termsAccepted ? new Date() : null,
      })
      .returning();

    // 3. Create order item
    await this.db.insert(orderItems).values({
      orderId: newOrder.id,
      productId: product.id,
      quantity: 1,
      unitItemValue: itemValue.toFixed(2),
      unitCommissionAmount: escrowFee.feeAmount.toFixed(2),
      totalPrice: totalAmount.toFixed(2),
    });

    // 4. Create payment record in SUBMITTED status
    const paymentReference = `EST-PAY-${Date.now().toString(36).toUpperCase()}`;

    const [payment] = await this.db
      .insert(payments)
      .values({
        orderId: newOrder.id,
        payerId: buyerId,
        purpose: "ORDER_ESCROW",
        provider: input.channel === "CHAPA" ? "CHAPA" : "MANUAL_RECEIPT",
        paymentReference,
        amount: totalAmount.toFixed(2),
        channel: input.channel,
        status: "SUBMITTED",
        receivingAccountNumber: receivingAccount,
      })
      .returning();

    // 5. Create payment evidence (screenshot + transaction reference)
    await this.db.insert(paymentEvidence).values({
      paymentId: payment.id,
      uploaderId: buyerId,
      bankTransactionReference: input.bankTransactionReference,
      senderAccountOrPhone: input.senderAccountOrPhone || "In-App P2P Checkout",
      screenshotUrl: input.screenshotUrl || "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205488/estud/products/d0oj33bk0mas5z7m8kws.jpg",
      notes: input.notes || `Optional In-App P2P SafeTrade for ${product.title}`,
      verificationStatus: "PENDING",
    });

    // 6. Record order timeline
    await this.db.insert(orderTimeline).values({
      orderId: newOrder.id,
      status: "PAYMENT_SUBMITTED",
      actorId: buyerId,
      notes: transferVerification.verified
        ? `Buyer ${input.channel} transfer (${input.bankTransactionReference}) verified automatically for ETB ${transferVerification.verifiedAmount.toFixed(2)}.`
        : `Buyer submitted ${input.channel} proof with ref ${input.bankTransactionReference}. Escrow funds locked pending admin verification.`,
    });

    await recordAuditLog({
      db: this.db,
      actorId: buyerId,
      action: "ESCROW_PAYMENT_SUBMITTED",
      targetType: "payment",
      targetId: payment.id,
      metadata: {
        orderId: newOrder.id,
        totalAmount,
        channel: input.channel,
        bankRef: input.bankTransactionReference,
      },
    });

    let autoVerified = false;
    if (transferVerification.verified) {
      const finance = new FinanceService(this.db);
      await finance.settleVerifiedPayment(payment.id, "auto-transfer-verify", {
        transactionRef: transferVerification.referenceNumber || input.bankTransactionReference.trim(),
        receiptUrl: input.screenshotUrl || undefined,
        gatewayMetadata: {
          method: transferVerification.method,
          verifiedAmount: transferVerification.verifiedAmount,
          receiptNumber: transferVerification.receiptNumber,
          receiverAccount: transferVerification.receiverAccount,
          senderName: transferVerification.senderName,
        },
      });
      autoVerified = true;
    } else {
      // Dispatch notifications for pending admin review
      try {
        if (product.sellerId) {
          await this.db.insert(notifications).values({
            userId: product.sellerId,
            title: "New Safe Handover Order",
            body: `A student submitted payment for "${product.title}". It is awaiting admin verification.`,
            type: "ORDER",
            data: { orderId: newOrder.id, productId: product.id },
          });
        }

        await this.db.insert(notifications).values({
          userId: buyerId,
          title: "Payment Received in Safe Protection",
          body: `Your payment of ETB ${totalAmount.toFixed(2)} with reference ${input.bankTransactionReference} has been received and queued for campus admin verification.`,
          type: "PAYMENT",
          data: { orderId: newOrder.id, paymentId: payment.id },
        });
      } catch (notifErr) {
        console.warn("[Orders] Notification dispatch non-fatal error:", notifErr);
      }
    }

    return {
      success: true,
      order: newOrder,
      payment,
      orderNumber,
      autoVerified,
    };
  }

  async initiateTxsureEscrowCheckout(
    buyerId: string,
    input: z.infer<typeof initiateTxsureEscrowSchema>
  ) {
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!input.productId || !UUID_REGEX.test(input.productId)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "A valid product ID is required for TXSure checkout.",
      });
    }

    const product = await this.db.query.products.findFirst({
      where: eq(products.id, input.productId),
    });

    if (!product) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Product not found.",
      });
    }

    if (product.status !== "APPROVED") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "This listing must be approved and available before it can be purchased.",
      });
    }

    if (product.sellerId === buyerId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "You cannot purchase your own listing.",
      });
    }

    const existingActiveOrder = await this.db.query.orders.findFirst({
      where: and(
        eq(orders.productId, product.id),
        inArray(orders.status, [
          "PAYMENT_VERIFIED",
          "IN_DELIVERY",
          "DELIVERED",
          "COMPLETED",
        ])
      ),
    });

    if (existingActiveOrder) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "This item already has an active or completed escrow order.",
      });
    }

    const settings = await getPlatformSettings(this.db);
    const itemValue = Number(product.approvedItemValue || product.proposedPrice || 0);
    const escrowFee = calculateCustomFee(
      itemValue,
      settings.escrowFeeType,
      Number(settings.escrowFeeValue)
    );
    const totalAmount = Number((itemValue + escrowFee.feeAmount).toFixed(2));
    const orderNumber = `EST-ORD-${Date.now().toString(36).toUpperCase()}`;

    const [newOrder] = await this.db
      .insert(orders)
      .values({
        orderNumber,
        buyerId,
        sellerId: product.sellerId,
        productId: product.id,
        status: "PAYMENT_PENDING",
        itemValue: itemValue.toFixed(2),
        feeType: escrowFee.feeType,
        feeValue: escrowFee.feeValue.toFixed(2),
        commissionRate: escrowFee.effectiveRate.toFixed(4),
        commissionAmount: escrowFee.feeAmount.toFixed(2),
        deliveryFee: "0.00",
        totalAmount: totalAmount.toFixed(2),
        termsAcceptedAt: input.termsAccepted ? new Date() : null,
      })
      .returning();

    await this.db.insert(orderItems).values({
      orderId: newOrder.id,
      productId: product.id,
      quantity: 1,
      unitItemValue: itemValue.toFixed(2),
      unitCommissionAmount: escrowFee.feeAmount.toFixed(2),
      totalPrice: totalAmount.toFixed(2),
    });

    const paymentReference = `EST-PAY-${Date.now().toString(36).toUpperCase()}`;
    const [payment] = await this.db
      .insert(payments)
      .values({
        orderId: newOrder.id,
        payerId: buyerId,
        purpose: "ORDER_ESCROW",
        provider: "TXSURE",
        paymentReference,
        amount: totalAmount.toFixed(2),
        channel: "TXSURE",
        status: "PENDING",
        receivingAccountNumber: "TXSure Gateway",
      })
      .returning();

    let session;
    try {
      session = await createTxsureCheckoutSession({
        db: this.db,
        userId: buyerId,
        amount: totalAmount,
        paymentId: payment.id,
        paymentReference,
        purpose: "ORDER_ESCROW",
        entityId: newOrder.id,
        returnPath: input.returnPath || "/activity",
        webBaseUrl: input.webBaseUrl,
        metadata: {
          orderId: newOrder.id,
          orderNumber,
          productId: product.id,
          productTitle: product.title.slice(0, 80),
        },
      });
    } catch (err) {
      await this.db
        .update(payments)
        .set({ status: "REJECTED", updatedAt: new Date() })
        .where(eq(payments.id, payment.id));
      await this.db
        .update(orders)
        .set({
          status: "CANCELLED",
          cancellationReason: "Failed to initialize TXSure checkout session",
          cancelledAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(orders.id, newOrder.id));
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

    await this.db.insert(orderTimeline).values({
      orderId: newOrder.id,
      status: "PAYMENT_PENDING",
      actorId: buyerId,
      notes: `TXSure checkout session created (${session.reference}). Awaiting payer transfer.`,
    });

    await recordAuditLog({
      db: this.db,
      actorId: buyerId,
      action: "ESCROW_TXSURE_SESSION_CREATED",
      targetType: "payment",
      targetId: payment.id,
      metadata: {
        orderId: newOrder.id,
        orderNumber,
        totalAmount,
        txsureSessionId: session.id,
        txsureReference: session.reference,
      },
    });

    return {
      success: true,
      checkoutUrl: session.checkoutUrl,
      txsureSessionId: session.id,
      txsureReference: session.reference,
      order: newOrder,
      payment: updatedPayment,
      orderNumber,
    };
  }

  async sellerRespond(sellerId: string, input: z.infer<typeof sellerRespondOrderSchema>) {
    const order = await this.db.query.orders.findFirst({
      where: eq(orders.id, input.orderId),
    });

    if (!order) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
    }

    if (order.sellerId !== sellerId) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only the designated seller can respond.",
      });
    }

    if (order.status !== "REQUESTED") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Order is no longer awaiting response.",
      });
    }

    if (input.accept) {
      await this.db
        .update(orders)
        .set({
          status: "PAYMENT_PENDING",
          sellerAcceptedAt: new Date(),
        })
        .where(eq(orders.id, order.id));

      const paymentReference = `EST-PAY-${Date.now().toString(36).toUpperCase()}`;
      await this.db.insert(payments).values({
        orderId: order.id,
        paymentReference,
        amount: order.totalAmount,
        channel: "TELEBIRR",
        status: "PENDING",
        receivingAccountNumber: "0911000000 / CBE 1000222333444",
      });

      await this.db.insert(orderTimeline).values({
        orderId: order.id,
        status: "PAYMENT_PENDING",
        actorId: sellerId,
        notes: "Seller accepted purchase. Awaiting buyer payment.",
      });

      return { status: "PAYMENT_PENDING" };
    } else {
      await this.db
        .update(orders)
        .set({
          status: "SELLER_REJECTED",
          sellerRejectedAt: new Date(),
          rejectionReason: input.rejectionReason,
        })
        .where(eq(orders.id, order.id));

      await this.db.insert(orderTimeline).values({
        orderId: order.id,
        status: "SELLER_REJECTED",
        actorId: sellerId,
        notes: `Seller declined: ${input.rejectionReason || "No reason specified."}`,
      });

      return { status: "SELLER_REJECTED" };
    }
  }

  async getBuyerOrders(buyerId: string) {
    const [rows, dismissedIds] = await Promise.all([
      this.db.query.orders.findMany({
        where: eq(orders.buyerId, buyerId),
        orderBy: [desc(orders.createdAt)],
        limit: 100,
        with: {
          product: { with: { images: true, campus: true } },
          seller: { with: { profile: true } },
          payments: { with: { evidence: true } },
          delivery: true,
        },
      }),
      getDismissedActivityIds(this.db, buyerId, ACTIVITY_DISMISS_ACTIONS.BUYER_ORDER),
    ]);
    return rows.filter((r) => !dismissedIds.has(r.id));
  }

  async completeMobileOrder(buyerId: string, orderId: string) {
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!UUID_REGEX.test(orderId)) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid order ID." });
    }

    const order = await this.db.query.orders.findFirst({
      where: eq(orders.id, orderId),
    });

    if (!order) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
    }

    if (order.buyerId !== buyerId) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only the buyer on this order can confirm receipt.",
      });
    }

    if (!["PAYMENT_VERIFIED", "IN_DELIVERY", "DELIVERED"].includes(order.status)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Order payment must be verified before confirming completion.",
      });
    }

    await this.db
      .update(orders)
      .set({
        status: "COMPLETED",
        completedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id));

    await this.db.insert(orderTimeline).values({
      orderId: order.id,
      status: "COMPLETED",
      actorId: buyerId,
      notes: "Buyer physically inspected item and confirmed SafeTrade handover on Mobile.",
    });

    await recordAuditLog({
      db: this.db,
      actorId: buyerId,
      action: "MOBILE_ORDER_COMPLETED",
      targetType: "order",
      targetId: order.id,
      metadata: { orderNumber: order.orderNumber },
    });

    return { success: true, status: "COMPLETED", orderId: order.id };
  }

  /**
   * Mutual P2P handover confirmation (Buyer receipt / PIN or Seller handover)
   */
  async confirmP2PHandover(
    actorId: string,
    input: z.infer<typeof confirmP2PHandoverSchema>
  ) {
    const order = await this.db.query.orders.findFirst({
      where: eq(orders.id, input.orderId),
      with: { delivery: true },
    });

    if (!order) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
    }

    if (input.role === "BUYER" && order.buyerId !== actorId) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only the buyer on this order can confirm buyer receipt.",
      });
    }

    if (input.role === "SELLER" && order.sellerId !== actorId) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only the seller on this order can confirm item handover.",
      });
    }

    if (!["PAYMENT_VERIFIED", "IN_DELIVERY", "DELIVERED"].includes(order.status)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Order payment must be verified before confirming handover.",
      });
    }

    if (input.role === "BUYER" && order.delivery?.recipientHandoverCode) {
      if (
        !input.handoverPin ||
        input.handoverPin.trim() !== order.delivery.recipientHandoverCode.trim()
      ) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Invalid or missing handover PIN. Please enter your unlocked 4-digit PIN.",
        });
      }
    }

    const sellerConfirmed =
      order.sellerHandoverConfirmed || input.role === "SELLER";
    const buyerConfirmed =
      order.buyerReceiptConfirmed || input.role === "BUYER";

    const nextStatus =
      sellerConfirmed && buyerConfirmed
        ? "COMPLETED"
        : buyerConfirmed
        ? "DELIVERED"
        : order.status;

    const [updated] = await this.db
      .update(orders)
      .set({
        sellerHandoverConfirmed: sellerConfirmed,
        buyerReceiptConfirmed: buyerConfirmed,
        status: nextStatus,
        ...(nextStatus === "COMPLETED" ? { completedAt: new Date() } : {}),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id))
      .returning();

    if (nextStatus === "COMPLETED") {
      const existingPayout = await this.db.query.sellerPayouts.findFirst({
        where: eq(sellerPayouts.orderId, order.id),
      });
      if (!existingPayout) {
        const [sellerUser, sellerCreds] = await Promise.all([
          this.db.query.users.findFirst({ where: eq(users.id, order.sellerId) }),
          this.db.query.userCredentials.findFirst({
            where: eq(userCredentials.userId, order.sellerId),
          }),
        ]);
        await this.db.insert(sellerPayouts).values({
          orderId: order.id,
          sellerId: order.sellerId,
          payoutReference: `EST-PO-${Date.now().toString(36).toUpperCase()}`,
          payableAmount: order.itemValue,
          payoutChannel: (sellerCreds?.payoutChannel as any) || "TELEBIRR",
          sellerAccountNumber:
            sellerCreds?.payoutAccountNumber || sellerUser?.phoneNumber || "PENDING_ACCOUNT",
          sellerAccountName:
            sellerCreds?.payoutAccountName || sellerUser?.name || "Campus Seller",
          status: "PENDING",
        });
      }
    }

    if (buyerConfirmed && order.delivery?.id) {
      await this.db
        .update(deliveries)
        .set({ status: "DELIVERED", deliveredAt: new Date(), updatedAt: new Date() })
        .where(eq(deliveries.id, order.delivery.id));
    }

    await this.db.insert(orderTimeline).values({
      orderId: order.id,
      status: nextStatus,
      actorId,
      notes:
        input.role === "BUYER"
          ? "Buyer confirmed physical inspection & receipt in P2P Escrow."
          : "Seller confirmed item handover to buyer.",
    });

    await recordAuditLog({
      db: this.db,
      actorId,
      action: `P2P_${input.role}_CONFIRMED`,
      targetType: "order",
      targetId: order.id,
      metadata: { sellerConfirmed, buyerConfirmed, nextStatus },
    });

    return updated;
  }

  async getSellerOrders(sellerId: string) {
    const [rows, dismissedIds] = await Promise.all([
      this.db.query.orders.findMany({
        where: eq(orders.sellerId, sellerId),
        orderBy: [desc(orders.createdAt)],
        with: {
          product: { with: { images: true, campus: true } },
          buyer: { with: { profile: true } },
          payments: { with: { evidence: true } },
          payout: true,
          delivery: true,
        },
      }),
      getDismissedActivityIds(this.db, sellerId, ACTIVITY_DISMISS_ACTIONS.SELLER_ORDER),
    ]);
    return rows.filter((r) => !dismissedIds.has(r.id));
  }

  async deleteMyOrder(userId: string, orderId: string, role: "BUYER" | "SELLER" = "BUYER") {
    const order = await this.db.query.orders.findFirst({
      where: and(
        eq(orders.id, orderId),
        role === "BUYER" ? eq(orders.buyerId, userId) : eq(orders.sellerId, userId)
      ),
      with: { payments: { limit: 1 } },
    });

    if (!order) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
    }

    if (isOrderPending(order.status, order.payments?.[0]?.status)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Pending or active orders cannot be deleted.",
      });
    }

    const action =
      role === "BUYER"
        ? ACTIVITY_DISMISS_ACTIONS.BUYER_ORDER
        : ACTIVITY_DISMISS_ACTIONS.SELLER_ORDER;
    await dismissActivityIds(this.db, userId, action, "order", [order.id]);
    return { success: true, id: order.id };
  }

  async clearNonPendingOrders(userId: string, role: "BUYER" | "SELLER" = "BUYER") {
    const action =
      role === "BUYER"
        ? ACTIVITY_DISMISS_ACTIONS.BUYER_ORDER
        : ACTIVITY_DISMISS_ACTIONS.SELLER_ORDER;
    const [rows, dismissedIds] = await Promise.all([
      this.db.query.orders.findMany({
        where: role === "BUYER" ? eq(orders.buyerId, userId) : eq(orders.sellerId, userId),
        with: { payments: { limit: 1 } },
      }),
      getDismissedActivityIds(this.db, userId, action),
    ]);

    const targets = rows
      .filter(
        (r) => !dismissedIds.has(r.id) && !isOrderPending(r.status, r.payments?.[0]?.status)
      )
      .map((r) => r.id);

    const deletedCount = await dismissActivityIds(this.db, userId, action, "order", targets);
    return { success: true, deletedCount };
  }

  async getById(userId: string, userRole: string, orderId: string) {
    const order = await this.db.query.orders.findFirst({
      where: eq(orders.id, orderId),
      with: {
        product: { with: { images: true } },
        buyer: { with: { profile: true } },
        seller: { with: { profile: true } },
        payments: { with: { evidence: true } },
        payout: true,
        delivery: true,
        timeline: true,
        dispute: true,
      },
    });

    if (!order) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
    }

    if (order.buyerId !== userId && order.sellerId !== userId && userRole !== "admin") {
      throw new TRPCError({ code: "FORBIDDEN", message: "Access denied." });
    }

    return order;
  }

  /**
   * Admin: List all marketplace orders with filters & pagination
   */
  async adminListOrders(input: z.infer<typeof adminListOrdersFilterSchema>) {
    const conditions = [];

    if (input.status !== "ALL") {
      conditions.push(eq(orders.status, input.status as any));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (input.page - 1) * input.pageSize;

    const [items, totalRes] = await Promise.all([
      this.db.query.orders.findMany({
        where: whereClause,
        limit: input.pageSize,
        offset,
        orderBy: [desc(orders.createdAt)],
        with: {
          product: { with: { images: true } },
          buyer: { with: { profile: true } },
          seller: { with: { profile: true } },
          payments: true,
          delivery: true,
        },
      }),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(orders)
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

  /**
   * Admin: Override or update order state
   */
  async adminUpdateOrderStatus(adminId: string, input: z.infer<typeof adminUpdateOrderStatusSchema>) {
    const resolvedAdminId = await resolveRealAdminId(this.db, adminId);
    const order = await this.db.query.orders.findFirst({
      where: eq(orders.id, input.orderId),
    });

    if (!order) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
    }

    await this.db
      .update(orders)
      .set({
        status: input.status,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, input.orderId));

    await this.db.insert(orderTimeline).values({
      orderId: input.orderId,
      status: input.status,
      actorId: resolvedAdminId,
      notes: input.notes || `Order status updated by admin to ${input.status}`,
    });

    await recordAuditLog({
      db: this.db,
      actorId: resolvedAdminId,
      action: `ORDER_STATUS_${input.status}`,
      targetType: "order",
      targetId: input.orderId,
      metadata: { previousStatus: order.status, newStatus: input.status, notes: input.notes },
    });

    return { success: true, status: input.status };
  }
}
