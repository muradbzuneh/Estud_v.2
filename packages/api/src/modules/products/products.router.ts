import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../../core/trpc";
import { enforceRateLimit } from "../../core/rate-limit";
import { ProductsService } from "./products.service";
import {
  listProductsFilterSchema,
  submitListingSchema,
  submitMobileListingSchema,
  submitPostingFeeSchema,
  initiatePostingFeeCheckoutSchema,
  adminValuationSchema,
  adminApproveSchema,
  adminListProductsFilterSchema,
  adminUpdateProductStatusSchema,
  adminBulkProductActionSchema,
  adminCreateCategorySchema,
  adminUpdateCategorySchema,
  adminListEducationalFilterSchema,
  adminModerateEducationalSchema,
  adminCreateProductSchema,
  adminUpdateProductDetailsSchema,
  adminDeleteProductSchema,
} from "./products.schema";

export const productsRouter = router({
  list: publicProcedure
    .input(listProductsFilterSchema)
    .query(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.list(input);
    }),

  getById: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.getById(input.id);
    }),

  submitListing: protectedProcedure
    .input(submitListingSchema)
    .mutation(async ({ ctx, input }) => {
      enforceRateLimit(`listing:${ctx.user.id}`, 10, 60_000);
      const service = new ProductsService(ctx.db);
      return service.submitListing(ctx.user.id, input);
    }),

  submitMobileListing: protectedProcedure
    .input(submitMobileListingSchema)
    .mutation(async ({ ctx, input }) => {
      enforceRateLimit(`listing:${ctx.user.id}`, 10, 60_000);
      const service = new ProductsService(ctx.db);
      return service.submitMobileListing({
        ...input,
        sellerId: ctx.user.id,
      });
    }),

  listMyMobileListings: protectedProcedure
    .input(z.object({ sellerId: z.string().optional() }).optional())
    .query(async ({ ctx }) => {
      const service = new ProductsService(ctx.db);
      return service.listMobileSubmittedListings(ctx.user.id);
    }),

  deleteMyListing: protectedProcedure
    .input(z.object({ productId: z.string().uuid(), sellerId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.deleteMyListing(ctx.user.id, input.productId);
    }),

  updateMyListing: protectedProcedure
    .input(
      z.object({
        productId: z.string().uuid(),
        title: z.string().min(3).max(120).optional(),
        description: z.string().min(5).max(3000).optional(),
        proposedPrice: z.number().positive().optional(),
        condition: z.enum(["NEW", "LIKE_NEW", "GOOD", "FAIR"]).optional(),
        isExchangeEligible: z.boolean().optional(),
        showSellerContact: z.boolean().optional(),
        allowInAppP2P: z.boolean().optional(),
        sellerContactPhone: z.string().optional(),
        sellerContactHandle: z.string().optional(),
        sellerContactAddress: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.updateMyListing(ctx.user.id, input);
    }),

  clearNonPendingListings: protectedProcedure
    .input(z.object({ sellerId: z.string().optional() }).optional())
    .mutation(async ({ ctx }) => {
      const service = new ProductsService(ctx.db);
      return service.clearNonPendingListings(ctx.user.id);
    }),

  submitPostingFeePayment: protectedProcedure
    .input(submitPostingFeeSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.submitPostingFeePayment(ctx.user.id, input);
    }),

  initiatePostingFeeCheckout: protectedProcedure
    .input(initiatePostingFeeCheckoutSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.initiatePostingFeeCheckout(ctx.user.id, input);
    }),

  adminValuate: adminProcedure
    .input(adminValuationSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.adminValuate(ctx.user.id, input);
    }),

  adminApproveListing: adminProcedure
    .input(adminApproveSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.adminApprove(ctx.user.id, input);
    }),

  adminList: adminProcedure
    .input(adminListProductsFilterSchema)
    .query(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.adminList(input);
    }),

  adminGetStats: adminProcedure.query(async ({ ctx }) => {
    const service = new ProductsService(ctx.db);
    return service.adminGetStats();
  }),

  adminGetDashboardMetrics: adminProcedure.query(async ({ ctx }) => {
    const service = new ProductsService(ctx.db);
    return service.adminGetDashboardMetrics();
  }),

  adminUpdateStatus: adminProcedure
    .input(adminUpdateProductStatusSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.adminUpdateStatus(ctx.user.id, input);
    }),

  adminBulkAction: adminProcedure
    .input(adminBulkProductActionSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.adminBulkAction(ctx.user.id, input);
    }),

  listCategories: publicProcedure.query(async ({ ctx }) => {
    const service = new ProductsService(ctx.db);
    return service.listCategoriesLight();
  }),

  adminListCategories: publicProcedure.query(async ({ ctx }) => {
    const service = new ProductsService(ctx.db);
    return service.adminListCategories();
  }),

  adminCreateCategory: adminProcedure
    .input(adminCreateCategorySchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.adminCreateCategory(ctx.user.id, input);
    }),

  adminUpdateCategory: adminProcedure
    .input(adminUpdateCategorySchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.adminUpdateCategory(ctx.user.id, input);
    }),

  adminListEducationalMaterials: adminProcedure
    .input(adminListEducationalFilterSchema)
    .query(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.adminListEducationalMaterials(input);
    }),

  adminModerateEducationalMaterial: adminProcedure
    .input(adminModerateEducationalSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.adminModerateEducationalMaterial(ctx.user.id, input);
    }),

  adminCreateProduct: adminProcedure
    .input(adminCreateProductSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.adminCreateProduct(ctx.user.id, input);
    }),

  adminUpdateProductDetails: adminProcedure
    .input(adminUpdateProductDetailsSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.adminUpdateProductDetails(ctx.user.id, input);
    }),

  adminDeleteProduct: adminProcedure
    .input(adminDeleteProductSchema)
    .mutation(async ({ ctx, input }) => {
      const service = new ProductsService(ctx.db);
      return service.adminDeleteProduct(ctx.user.id, input);
    }),
});

