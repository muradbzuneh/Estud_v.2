import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  tradeMessages,
  orders,
  exchanges,
  users,
  notifications,
  eq,
  asc,
  inArray,
} from "@estud/db";
import { router, protectedProcedure } from "../../core/trpc";
import { enforceRateLimit } from "../../core/rate-limit";

const threadInputSchema = z
  .object({
    orderId: z.string().uuid().optional(),
    exchangeId: z.string().uuid().optional(),
  })
  .refine((v) => Boolean(v.orderId || v.exchangeId), {
    message: "orderId or exchangeId is required.",
  });

export const messagesRouter = router({
  list: protectedProcedure
    .input(threadInputSchema)
    .query(async ({ ctx, input }) => {
      if (input.orderId) {
        const order = await ctx.db.query.orders.findFirst({
          where: eq(orders.id, input.orderId),
        });
        if (!order) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
        }
        if (order.buyerId !== ctx.user.id && order.sellerId !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Access denied." });
        }
      }

      if (input.exchangeId) {
        const exchange = await ctx.db.query.exchanges.findFirst({
          where: eq(exchanges.id, input.exchangeId),
        });
        if (!exchange) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Exchange not found." });
        }
        if (exchange.requesterId !== ctx.user.id && exchange.receiverId !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Access denied." });
        }
      }

      const rows = await ctx.db.query.tradeMessages.findMany({
        where: input.orderId
          ? eq(tradeMessages.orderId, input.orderId)
          : eq(tradeMessages.exchangeId, input.exchangeId!),
        orderBy: [asc(tradeMessages.createdAt)],
        limit: 100,
      });

      const senderIds = [...new Set(rows.map((r) => r.senderId))];
      const senderUsers =
        senderIds.length > 0
          ? await ctx.db.query.users.findMany({
              where: inArray(users.id, senderIds),
              columns: { id: true, name: true },
            })
          : [];
      const nameMap = new Map(senderUsers.map((u) => [u.id, u.name || "Student"]));

      return rows.map((r) => ({
        ...r,
        senderName: nameMap.get(r.senderId) || "Student",
        isMe: r.senderId === ctx.user.id,
      }));
    }),

  send: protectedProcedure
    .input(
      z
        .object({
          orderId: z.string().uuid().optional(),
          exchangeId: z.string().uuid().optional(),
          body: z.string().trim().min(1).max(1000),
        })
        .refine((v) => Boolean(v.orderId || v.exchangeId), {
          message: "orderId or exchangeId is required.",
        })
    )
    .mutation(async ({ ctx, input }) => {
      enforceRateLimit(`msg:${ctx.user.id}`, 30, 60_000);

      let recipientId: string | null = null;
      let refLabel = "";

      if (input.orderId) {
        const order = await ctx.db.query.orders.findFirst({
          where: eq(orders.id, input.orderId),
        });
        if (!order) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
        }
        if (order.buyerId !== ctx.user.id && order.sellerId !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Access denied." });
        }
        recipientId = order.buyerId === ctx.user.id ? order.sellerId : order.buyerId;
        refLabel = order.orderNumber;
      } else if (input.exchangeId) {
        const exchange = await ctx.db.query.exchanges.findFirst({
          where: eq(exchanges.id, input.exchangeId),
        });
        if (!exchange) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Exchange not found." });
        }
        if (exchange.requesterId !== ctx.user.id && exchange.receiverId !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Access denied." });
        }
        recipientId =
          exchange.requesterId === ctx.user.id ? exchange.receiverId : exchange.requesterId;
        refLabel = exchange.exchangeNumber;
      }

      const [created] = await ctx.db
        .insert(tradeMessages)
        .values({
          orderId: input.orderId,
          exchangeId: input.exchangeId,
          senderId: ctx.user.id,
          body: input.body,
        })
        .returning();

      if (recipientId) {
        try {
          await ctx.db.insert(notifications).values({
            userId: recipientId,
            title: `New Meetup Message (${refLabel})`,
            body: input.body.slice(0, 120),
            type: "MESSAGE",
            data: { orderId: input.orderId, exchangeId: input.exchangeId },
          });
        } catch {}
      }

      return created;
    }),
});
