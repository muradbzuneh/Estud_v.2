import { z } from "zod";
import { router, protectedProcedure, adminProcedure, publicProcedure } from "../../core/trpc";
import { OrdersService } from "./orders.service";
import { resolveRealStudentId } from "../../core/admin-resolver";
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
  checkoutWithEscrow: publicProcedure
    .input(checkoutWithEscrowSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      const buyerId = await resolveRealStudentId(ctx.db, ctx.user?.id);
      return service.checkoutWithEscrow(buyerId, input);
    }),

  initiateTxsureEscrowCheckout: publicProcedure
    .input(initiateTxsureEscrowSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      const buyerId = await resolveRealStudentId(ctx.db, ctx.user?.id);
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

  listMobileOrders: publicProcedure
    .input(z.object({ buyerId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      const buyerId = await resolveRealStudentId(ctx.db, ctx.user?.id || input?.buyerId);
      return service.getBuyerOrders(buyerId);
    }),

  deleteMyOrder: publicProcedure
    .input(
      z.object({
        orderId: z.string().uuid(),
        role: z.enum(["BUYER", "SELLER"]).default("BUYER"),
        userId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      const actorId = await resolveRealStudentId(ctx.db, ctx.user?.id || input.userId);
      return service.deleteMyOrder(actorId, input.orderId, input.role);
    }),

  clearNonPendingOrders: publicProcedure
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
      const actorId = await resolveRealStudentId(ctx.db, ctx.user?.id || input?.userId);
      return service.clearNonPendingOrders(actorId, input?.role ?? "BUYER");
    }),

  completeMobileOrder: publicProcedure
    .input(z.object({ orderId: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      const buyerId = await resolveRealStudentId(ctx.db, ctx.user?.id);
      return service.completeMobileOrder(buyerId, input.orderId);
    }),

  getSellerOrders: protectedProcedure.query(async ({ ctx }) => {
    const service = new OrdersService(ctx.db);
    return service.getSellerOrders(ctx.user.id);
  }),

  listSellerMobileOrders: publicProcedure
    .input(z.object({ sellerId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      const sellerId = await resolveRealStudentId(ctx.db, ctx.user?.id || input?.sellerId);
      return service.getSellerOrders(sellerId);
    }),

  confirmP2PHandover: publicProcedure
    .input(confirmP2PHandoverSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      const actorId = await resolveRealStudentId(ctx.db, ctx.user?.id);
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

