import { TRPCError } from "@trpc/server";
import {
  transactionDisputes,
  disputeEvidence,
  orders,
  orderTimeline,
  exchanges,
  payments,
  eq,
  and,
  desc,
  sql,
  type EstudDatabase,
} from "@estud/db";
import { recordAuditLog } from "../../core/audit";
import type { z } from "zod";
import type {
  raiseDisputeSchema,
  adminResolveDisputeSchema,
  adminListDisputesFilterSchema,
} from "./disputes.schema";

export class DisputesService {
  constructor(private db: EstudDatabase) {}

  async raiseDispute(userId: string, input: z.infer<typeof raiseDisputeSchema>) {
    if (!input.orderId && !input.exchangeId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "An order ID or exchange ID is required to open a dispute.",
      });
    }

    if (input.orderId) {
      const order = await this.db.query.orders.findFirst({
        where: eq(orders.id, input.orderId),
      });
      if (!order) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
      }
      if (order.buyerId !== userId && order.sellerId !== userId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You can only raise a dispute on your own orders.",
        });
      }
    }

    if (input.exchangeId) {
      const exchange = await this.db.query.exchanges.findFirst({
        where: eq(exchanges.id, input.exchangeId),
      });
      if (!exchange) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Exchange not found." });
      }
      if (exchange.requesterId !== userId && exchange.receiverId !== userId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You can only raise a dispute on your own exchanges.",
        });
      }
    }

    const disputeNumber = `EST-DSP-${Date.now().toString(36).toUpperCase()}`;

    const [dispute] = await this.db
      .insert(transactionDisputes)
      .values({
        disputeNumber,
        orderId: input.orderId,
        exchangeId: input.exchangeId,
        raisedById: userId,
        reason: input.reason,
        description: input.description,
        status: "OPEN",
      })
      .returning();

    if (input.evidenceUrls && input.evidenceUrls.length > 0) {
      await this.db.insert(disputeEvidence).values(
        input.evidenceUrls.map((url) => ({
          disputeId: dispute.id,
          uploadedById: userId,
          fileUrl: url,
        }))
      );
    }

    // Freeze order payouts
    if (input.orderId) {
      await this.db
        .update(orders)
        .set({ status: "DISPUTED" })
        .where(eq(orders.id, input.orderId));

      await this.db.insert(orderTimeline).values({
        orderId: input.orderId,
        status: "DISPUTED",
        actorId: userId,
        notes: `Dispute opened (${input.reason}): ${input.description}`,
      });
    }

    // Freeze exchange
    if (input.exchangeId) {
      await this.db
        .update(exchanges)
        .set({ status: "DISPUTED", updatedAt: new Date() })
        .where(eq(exchanges.id, input.exchangeId));
    }

    await recordAuditLog({
      db: this.db,
      actorId: userId,
      action: "DISPUTE_RAISED",
      targetType: "dispute",
      targetId: dispute.id,
      metadata: { reason: input.reason },
    });

    return dispute;
  }

  async adminResolve(adminId: string, input: z.infer<typeof adminResolveDisputeSchema>) {
    const dispute = await this.db.query.transactionDisputes.findFirst({
      where: eq(transactionDisputes.id, input.disputeId),
      with: { order: true },
    });

    if (!dispute) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Dispute not found." });
    }

    await this.db
      .update(transactionDisputes)
      .set({
        status: input.status,
        adminResolutionSummary: input.summary,
        resolvedByAdminId: adminId,
        resolvedAt: new Date(),
      })
      .where(eq(transactionDisputes.id, dispute.id));

    if (dispute.order) {
      if (input.status === "RESOLVED_REFUND") {
        await this.db
          .update(orders)
          .set({ status: "REFUNDED" })
          .where(eq(orders.id, dispute.order.id));

        await this.db
          .update(payments)
          .set({ status: "REFUNDED", updatedAt: new Date() })
          .where(and(eq(payments.orderId, dispute.order.id), eq(payments.status, "VERIFIED")));

        await this.db.insert(orderTimeline).values({
          orderId: dispute.order.id,
          status: "REFUNDED",
          actorId: adminId,
          notes: `Dispute resolved in buyer favor. Refund approved: ${input.summary}`,
        });
      } else if (input.status === "RESOLVED_SELLER_FAVOR") {
        await this.db
          .update(orders)
          .set({ status: "DELIVERED" })
          .where(eq(orders.id, dispute.order.id));

        await this.db.insert(orderTimeline).values({
          orderId: dispute.order.id,
          status: "DELIVERED",
          actorId: adminId,
          notes: `Dispute cleared in seller favor. Payout unpaused: ${input.summary}`,
        });
      }
    }

    if (dispute.exchangeId) {
      if (input.status === "RESOLVED_REFUND") {
        await this.db
          .update(exchanges)
          .set({ status: "CANCELLED", updatedAt: new Date() })
          .where(eq(exchanges.id, dispute.exchangeId));
      } else if (input.status === "RESOLVED_SELLER_FAVOR") {
        await this.db
          .update(exchanges)
          .set({ status: "COMPLETED", updatedAt: new Date() })
          .where(eq(exchanges.id, dispute.exchangeId));
      }
    }

    await recordAuditLog({
      db: this.db,
      actorId: adminId,
      action: "DISPUTE_RESOLVED",
      targetType: "dispute",
      targetId: dispute.id,
      metadata: { status: input.status, summary: input.summary },
    });

    return { success: true };
  }

  /**
   * Admin: List all transaction disputes with evidence
   */
  async adminListDisputes(input: z.infer<typeof adminListDisputesFilterSchema>) {
    const conditions = [];

    if (input.status !== "ALL") {
      conditions.push(eq(transactionDisputes.status, input.status as any));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (input.page - 1) * input.pageSize;

    const [items, totalRes] = await Promise.all([
      this.db.query.transactionDisputes.findMany({
        where: whereClause,
        limit: input.pageSize,
        offset,
        orderBy: [desc(transactionDisputes.createdAt)],
        with: {
          raisedBy: { with: { profile: true } },
          evidence: true,
          order: {
            with: {
              product: true,
              seller: { with: { profile: true } },
              buyer: { with: { profile: true } },
            },
          },
        },
      }),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(transactionDisputes)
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
