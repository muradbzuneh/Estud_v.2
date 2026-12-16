import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../../core/trpc";
import { enforceRateLimit } from "../../core/rate-limit";
import { LostFoundService } from "./lost-found.service";
import {
  listLostFoundSchema,
  createLostFoundReportSchema,
  submitRecoveryClaimSchema,
  adminReviewClaimSchema,
  adminListLostFoundFilterSchema,
  adminAnnounceFoundSchema,
  adminUpdateLostFoundStatusSchema,
} from "./lost-found.schema";

export const lostFoundRouter = router({
  list: publicProcedure
    .input(listLostFoundSchema)
    .query(async ({ ctx, input }) => {
      const service = new LostFoundService(ctx.db);
      return service.list(input);
    }),

  findMatches: publicProcedure
    .input(z.object({ reportId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const service = new LostFoundService(ctx.db);
      return service.findMatches(input.reportId);
    }),

  listMyReports: protectedProcedure
    .input(z.object({ reporterId: z.string().optional() }).optional())
    .query(async ({ ctx }) => {
      const service = new LostFoundService(ctx.db);
      return service.listMyReports(ctx.user.id);
    }),

  createReport: protectedProcedure
    .input(createLostFoundReportSchema)
    .mutation(async ({ ctx, input }) => {
      enforceRateLimit(`lf_report:${ctx.user.id}`, 10, 60_000);
      const service = new LostFoundService(ctx.db);
      // Student submissions ALWAYS start as PENDING_APPROVAL until Admin approves them
      return service.createReport(ctx.user.id, input, "PENDING_APPROVAL");
    }),

  adminCreateReport: adminProcedure
    .input(createLostFoundReportSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new LostFoundService(ctx.db);
      return service.createReport(ctx.user.id, input, "OPEN");
    }),

  submitClaim: protectedProcedure
    .input(submitRecoveryClaimSchema)
    .mutation(async ({ ctx, input }) => {
      enforceRateLimit(`lf_claim:${ctx.user.id}`, 10, 60_000);
      const service = new LostFoundService(ctx.db);
      return service.submitClaim(ctx.user.id, input);
    }),

  closeMyReport: protectedProcedure
    .input(z.object({ reportId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const service = new LostFoundService(ctx.db);
      return service.closeMyReport(ctx.user.id, input.reportId);
    }),

  adminReviewClaim: adminProcedure
    .input(adminReviewClaimSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new LostFoundService(ctx.db);
      return service.adminReviewClaim(ctx.user.id, input);
    }),

  adminAnnounceFound: adminProcedure
    .input(adminAnnounceFoundSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new LostFoundService(ctx.db);
      return service.adminAnnounceFound(ctx.user.id, input);
    }),

  adminUpdateStatus: adminProcedure
    .input(adminUpdateLostFoundStatusSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new LostFoundService(ctx.db);
      return service.adminUpdateStatus(ctx.user.id, input);
    }),

  adminList: adminProcedure
    .input(adminListLostFoundFilterSchema)
    .query(async ({ ctx, input }) => {
      const service = new LostFoundService(ctx.db);
      return service.adminList(input);
    }),
});
