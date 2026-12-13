import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../../core/trpc";
import { ExchangesService } from "./exchanges.service";
import {
  proposeExchangeSchema,
  respondExchangeSchema,
  submitExchangeFeeSchema,
  initiateExchangeFeeCheckoutSchema,
  adminListExchangesFilterSchema,
  adminModerateExchangeSchema,
} from "./exchanges.schema";

export const exchangesRouter = router({
  propose: protectedProcedure
    .input(proposeExchangeSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ExchangesService(ctx.db);
      return service.propose(ctx.user.id, input);
    }),

  proposeMobile: publicProcedure
    .input(
      z.object({
        requestedProductId: z.string().min(1),
        offeredProductId: z.string().optional(),
        offeredItemTitle: z.string().optional(),
        offeredItemCondition: z.enum(["NEW", "LIKE_NEW", "GOOD", "FAIR"]).optional(),
        offeredItemEstimatedValue: z.number().positive().optional(),
        offeredItemImageUrl: z.string().optional(),
        campus: z.string().optional(),
        notes: z.string().optional(),
        requesterId: z.string().optional(),
        requesterName: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const service = new ExchangesService(ctx.db);
      return service.proposeMobile({
        ...input,
        requesterId: ctx.user?.id || input.requesterId,
      });
    }),

  listMobileExchanges: publicProcedure
    .input(z.object({ requesterId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const service = new ExchangesService(ctx.db);
      return service.listMobileExchanges(ctx.user?.id || input?.requesterId);
    }),

  deleteMyExchange: publicProcedure
    .input(z.object({ exchangeId: z.string().uuid(), userId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const service = new ExchangesService(ctx.db);
      return service.deleteMyExchange(ctx.user?.id || input.userId, input.exchangeId);
    }),

  clearNonPendingExchanges: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const service = new ExchangesService(ctx.db);
      return service.clearNonPendingExchanges(ctx.user?.id || input?.userId);
    }),

  respond: protectedProcedure
    .input(respondExchangeSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ExchangesService(ctx.db);
      return service.respond(ctx.user.id, input);
    }),

  listMyExchanges: protectedProcedure.query(async ({ ctx }) => {
    const service = new ExchangesService(ctx.db);
    return service.listMyExchanges(ctx.user.id);
  }),

  adminList: adminProcedure
    .input(adminListExchangesFilterSchema)
    .query(async ({ ctx, input }) => {
      const service = new ExchangesService(ctx.db);
      return service.adminList(input);
    }),

  adminModerate: adminProcedure
    .input(adminModerateExchangeSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ExchangesService(ctx.db);
      return service.adminModerate(ctx.user.id, input);
    }),

  submitExchangeFeeProof: publicProcedure
    .input(submitExchangeFeeSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ExchangesService(ctx.db);
      return service.submitExchangeFeeProof(ctx.user?.id || "", input);
    }),

  initiateExchangeFeeCheckout: publicProcedure
    .input(initiateExchangeFeeCheckoutSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ExchangesService(ctx.db);
      return service.initiateExchangeFeeCheckout(ctx.user?.id || "", input);
    }),
});
