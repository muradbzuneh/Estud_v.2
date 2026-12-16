import { z } from "zod";
import { router, protectedProcedure, adminProcedure, publicProcedure } from "../../core/trpc";
import { OrdersService } from "./orders.service";
import { resolveRealStudentId } from "../../core/admin-resolver";
import { enforceRateLimit } from "../../core/rate-limit";
import {
  createPurchaseRequestSchema,
  checkoutWithEscrowSchema,
  initiateTxsureEscrowSchema,
  confirmP2PHandoverSchema,
  sellerRespondOrderSchema,
  adminListOrdersFilterSchema,
  adminUpdateOrderStatusSchema,
} from "./orders.schema";

export const ordersRouter = router({
  checkoutWithEscrow: protectedProcedure
    .input(checkoutWithEscrowSchema)
    .mutation(async ({ ctx, input }) => {
      enforceRateLimit(`checkout:${ctx.user.id}`, 10, 60_000);
      const service = new OrdersService(ctx.db);
      const buyerId = await resolveRealStudentId(ctx.db, ctx.user.id);
      return service.checkoutWithEscrow(buyerId, input);
    }),

  initiateTxsureEscrowCheckout: protectedProcedure
    .input(initiateTxsureEscrowSchema)
    .mutation(async ({ ctx, input }) => {
      enforceRateLimit(`checkout:${ctx.user.id}`, 10, 60_000);
      const service = new OrdersService(ctx.db);
      const buyerId = await resolveRealStudentId(ctx.db, ctx.user.id);
      return service.initiateTxsureEscrowCheckout(buyerId, input);
    }),

  createPurchaseRequest: protectedProcedure
    .input(createPurchaseRequestSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      return service.createPurchaseRequest(ctx.user.id, input);
    }),

  sellerRespond: protectedProcedure
    .input(sellerRespondOrderSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      return service.sellerRespond(ctx.user.id, input);
    }),

  getBuyerOrders: protectedProcedure.query(async ({ ctx }) => {
    const service = new OrdersService(ctx.db);
    return service.getBuyerOrders(ctx.user.id);
  }),

  listMobileOrders: protectedProcedure
    .input(z.object({ buyerId: z.string().optional() }).optional())
    .query(async ({ ctx }) => {
      const service = new OrdersService(ctx.db);
      const buyerId = await resolveRealStudentId(ctx.db, ctx.user.id);
      return service.getBuyerOrders(buyerId);
    }),

  deleteMyOrder: protectedProcedure
    .input(
      z.object({
        orderId: z.string().uuid(),
        role: z.enum(["BUYER", "SELLER"]).default("BUYER"),
        userId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      const actorId = await resolveRealStudentId(ctx.db, ctx.user.id);
      return service.deleteMyOrder(actorId, input.orderId, input.role);
    }),

  clearNonPendingOrders: protectedProcedure
    .input(
      z
        .object({
          role: z.enum(["BUYER", "SELLER"]).default("BUYER"),
          userId: z.string().optional(),
        })
        .optional()
    )
    .mutation(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      const actorId = await resolveRealStudentId(ctx.db, ctx.user.id);
      return service.clearNonPendingOrders(actorId, input?.role ?? "BUYER");
    }),

  completeMobileOrder: protectedProcedure
    .input(z.object({ orderId: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      const buyerId = await resolveRealStudentId(ctx.db, ctx.user.id);
      return service.completeMobileOrder(buyerId, input.orderId);
    }),

  getSellerOrders: protectedProcedure.query(async ({ ctx }) => {
    const service = new OrdersService(ctx.db);
    return service.getSellerOrders(ctx.user.id);
  }),

  listSellerMobileOrders: protectedProcedure
    .input(z.object({ sellerId: z.string().optional() }).optional())
    .query(async ({ ctx }) => {
      const service = new OrdersService(ctx.db);
      const sellerId = await resolveRealStudentId(ctx.db, ctx.user.id);
      return service.getSellerOrders(sellerId);
    }),

  confirmP2PHandover: protectedProcedure
    .input(confirmP2PHandoverSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      const actorId = await resolveRealStudentId(ctx.db, ctx.user.id);
      return service.confirmP2PHandover(actorId, input);
    }),

  getById: protectedProcedure
    .input(z.object({ orderId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      return service.getById(ctx.user.id, ctx.user.role, input.orderId);
    }),

  adminListOrders: adminProcedure
    .input(adminListOrdersFilterSchema)
    .query(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      return service.adminListOrders(input);
    }),

  adminUpdateOrderStatus: adminProcedure
    .input(adminUpdateOrderStatusSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      return service.adminUpdateOrderStatus(ctx.user.id, input);
    }),
});

