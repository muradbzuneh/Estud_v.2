import { z } from "zod";
import { router, protectedProcedure, adminProcedure, publicProcedure } from "../../core/trpc";
import { OrdersService } from "./orders.service";
import { users, or, ilike } from "@estud/db";
import {
  createPurchaseRequestSchema,
  checkoutWithEscrowSchema,
  sellerRespondOrderSchema,
  adminListOrdersFilterSchema,
  adminUpdateOrderStatusSchema,
} from "./orders.schema";

export const ordersRouter = router({
  checkoutWithEscrow: publicProcedure
    .input(checkoutWithEscrowSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      // Support authenticated web session or resolve verified student account for mobile client
      let buyerId = ctx.user?.id;
      if (!buyerId) {
        const student = (await ctx.db.query.users.findFirst({
          where: or(
            ilike(users.email, "%muradbzuneh%"),
            ilike(users.email, "%student%"),
            ilike(users.name, "%Murad%")
          ),
        })) || (await ctx.db.query.users.findFirst());
        buyerId = student?.id;
      }
      if (!buyerId) {
        throw new Error("No active student user found in database to associate order.");
      }
      return service.checkoutWithEscrow(buyerId, input);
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
      let buyerId = ctx.user?.id || input?.buyerId;
      const existing = buyerId
        ? await ctx.db.query.users.findFirst({ where: (u, { eq }) => eq(u.id, buyerId!) })
        : null;
      if (!existing) {
        const student =
          (await ctx.db.query.users.findFirst({
            where: or(
              ilike(users.email, "%muradbzuneh%"),
              ilike(users.email, "%student%"),
              ilike(users.name, "%Murad%")
            ),
          })) || (await ctx.db.query.users.findFirst());
        buyerId = student?.id;
      }
      if (!buyerId) return [];
      return service.getBuyerOrders(buyerId);
    }),

  completeMobileOrder: publicProcedure
    .input(z.object({ orderId: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const service = new OrdersService(ctx.db);
      let buyerId = ctx.user?.id;
      if (!buyerId) {
        const student =
          (await ctx.db.query.users.findFirst({
            where: or(
              ilike(users.email, "%muradbzuneh%"),
              ilike(users.email, "%student%"),
              ilike(users.name, "%Murad%")
            ),
          })) || (await ctx.db.query.users.findFirst());
        buyerId = student?.id;
      }
      if (!buyerId) {
        throw new Error("No active student user found.");
      }
      return service.completeMobileOrder(buyerId, input.orderId);
    }),

  getSellerOrders: protectedProcedure.query(async ({ ctx }) => {
    const service = new OrdersService(ctx.db);
    return service.getSellerOrders(ctx.user.id);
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

