import { z } from "zod";
import { router, protectedProcedure } from "../../core/trpc";
import { generateUploadSignature } from "../../core/cloudinary";
import { enforceRateLimit } from "../../core/rate-limit";

export const uploadRouter = router({
  /**
   * Generates a signed upload ticket for direct browser or mobile image upload
   */
  getSignature: protectedProcedure
    .input(
      z.object({
        folder: z.enum(["products", "evidence", "avatars", "lost-found"]).default("products"),
      })
    )
    .mutation(({ ctx, input }) => {
      enforceRateLimit(`upload:${ctx.user.id}`, 20, 60_000);
      return generateUploadSignature(input.folder);
    }),
});
