import { z } from "zod";

export const listProductsFilterSchema = z.object({
  categoryId: z.string().uuid().nullable().optional(),
  institutionId: z.string().uuid().nullable().optional(),
  campusId: z.string().uuid().nullable().optional(),
  condition: z.enum(["NEW", "LIKE_NEW", "GOOD", "FAIR"]).nullable().optional(),
  isExchangeEligible: z.boolean().nullable().optional(),
  minPrice: z.number().nullable().optional(),
  maxPrice: z.number().nullable().optional(),
  search: z.string().nullable().optional(),
  limit: z.number().min(1).max(100).default(10),
  cursor: z.number().default(0),
});

export const feeTypeSchema = z.enum(["PERCENTAGE", "FIXED"]);

export const productStatusEnumSchema = z.enum([
  "DRAFT",
  "PENDING_VALUATION",
  "VALUED",
  "ACCEPTED_AWAITING_FEE",
  "FEE_SUBMITTED",
  "APPROVED",
  "REJECTED",
  "SOLD",
  "PAUSED",
  "ARCHIVED",
]);

export const submitMobileListingSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  description: z.string().optional(),
  category: z.string().default("laptops"),
  condition: z.enum(["NEW", "LIKE_NEW", "GOOD", "FAIR"]).default("LIKE_NEW"),
  price: z.number().positive("Price must be positive"),
  campus: z.string().optional(),
  imageUrl: z.string().optional(),
  images: z.array(z.string().min(1)).optional(),
  isExchangeEligible: z.boolean().default(false),
  sellerName: z.string().optional(),
  sellerId: z.string().optional(),
  sellerContactPhone: z.string().optional(),
  sellerContactHandle: z.string().optional(),
  sellerContactAddress: z.string().optional(),
  showSellerContact: z.boolean().default(false),
  allowInAppP2P: z.boolean().default(true),
  termsAccepted: z.boolean().default(true),
  status: z.enum(["APPROVED", "PENDING_VALUATION"]).default("PENDING_VALUATION"),
  initiatePayment: z.boolean().default(true),
  webBaseUrl: z.string().url().optional(),
  postingFeePaymentMethod: z.enum(["MANUAL", "TXSURE"]).optional(),
  postingFeeChannel: z.enum(["TELEBIRR", "CBE_BIRR", "CBE_TRANSFER"]).optional(),
  postingFeeTransactionRef: z.string().optional(),
  postingFeeScreenshotUrl: z.string().optional(),
}).superRefine((data, ctx) => {
  if (!data.showSellerContact && !data.allowInAppP2P) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Enable either direct seller contact or Protected Checkout.",
      path: ["allowInAppP2P"],
    });
  }
  if (data.showSellerContact) {
    const hasPhone = Boolean(data.sellerContactPhone?.trim());
    const hasHandle = Boolean(data.sellerContactHandle?.trim());
    if (!hasPhone && !hasHandle) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide a phone number or Telegram/WhatsApp handle when contact visibility is enabled.",
        path: ["sellerContactPhone"],
      });
    }
    if (!data.sellerContactAddress?.trim() && !data.campus?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide a campus or meetup address when contact visibility is enabled.",
        path: ["sellerContactAddress"],
      });
    }
  }
});

export const submitListingSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  categoryId: z.string().uuid(),
  condition: z.enum(["NEW", "LIKE_NEW", "GOOD", "FAIR"]),
  proposedPrice: z.number().positive(),
  isExchangeEligible: z.boolean().default(false),
  isEducationalMaterial: z.boolean().default(false),
  locationId: z.string().uuid().optional(),
  institutionId: z.string().uuid().optional(),
  campusId: z.string().uuid().optional(),
  images: z.array(z.string().min(1)).min(1),
  sellerContactPhone: z.string().optional(),
  sellerContactHandle: z.string().optional(),
  sellerContactAddress: z.string().optional(),
  showSellerContact: z.boolean().default(false),
  allowInAppP2P: z.boolean().default(true),
  termsAccepted: z.boolean().default(true),
  initiatePayment: z.boolean().default(true),
  webBaseUrl: z.string().url().optional(),
  postingFeePaymentMethod: z.enum(["MANUAL", "TXSURE"]).optional(),
  postingFeeChannel: z.enum(["TELEBIRR", "CBE_BIRR", "CBE_TRANSFER"]).optional(),
  postingFeeTransactionRef: z.string().optional(),
  postingFeeScreenshotUrl: z.string().optional(),
  attributes: z
    .array(z.object({ name: z.string(), value: z.string() }))
    .optional(),
  educationalDetails: z
    .object({
      materialTitle: z.string(),
      author: z.string().optional(),
      edition: z.string().optional(),
      fieldOfStudy: z.string().optional(),
      academicLevel: z.string().optional(),
      isbn: z.string().optional(),
      ownershipEvidenceUrl: z.string().url().optional(),
    })
    .optional(),
}).superRefine((data, ctx) => {
  if (!data.showSellerContact && !data.allowInAppP2P) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Enable either direct seller contact or Protected Checkout.",
      path: ["allowInAppP2P"],
    });
  }
  if (data.showSellerContact) {
    const hasPhone = Boolean(data.sellerContactPhone?.trim());
    const hasHandle = Boolean(data.sellerContactHandle?.trim());
    if (!hasPhone && !hasHandle) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide a phone number or Telegram/WhatsApp handle when contact visibility is enabled.",
        path: ["sellerContactPhone"],
      });
    }
    if (!data.sellerContactAddress?.trim() && !data.campusId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide your campus or meetup address when contact visibility is enabled.",
        path: ["sellerContactAddress"],
      });
    }
  }
});

export const adminValuationSchema = z.object({
  productId: z.string().uuid(),
  approvedValue: z.number().positive(),
  feeType: feeTypeSchema.optional(),
  feeValue: z.number().min(0).optional(),
  adminNotes: z.string().optional(),
  publishImmediatelyIfZeroFee: z.boolean().default(true),
});

export const submitPostingFeeSchema = z.object({
  productId: z.string().uuid(),
  channel: z.enum([
    "TELEBIRR",
    "CBE_BIRR",
    "CBE_TRANSFER",
    "AWASH_BIRR",
    "BOA_TRANSFER",
    "CHAPA",
    "TXSURE",
    "OTHER_BANK",
  ]),
  bankTransactionReference: z.string().min(2, "Enter your payment transaction reference"),
  screenshotUrl: z.string().optional(),
  senderAccountOrPhone: z.string().optional(),
  notes: z.string().optional(),
  provider: z
    .enum(["MANUAL_RECEIPT", "TXSURE", "CHAPA", "TELEBIRR_API", "CBE_API", "OCR_AUTO"])
    .default("MANUAL_RECEIPT"),
  ocrExtractedReference: z.string().optional(),
  ocrExtractedAmount: z.number().optional(),
  ocrConfidence: z.number().optional(),
});

export const initiatePostingFeeCheckoutSchema = z.object({
  productId: z.string().uuid(),
  returnPath: z.string().optional(),
  webBaseUrl: z.string().url().optional(),
});

export const adminApproveSchema = z.object({
  productId: z.string().uuid(),
  feedbackMessage: z.string().optional(),
  adminNotes: z.string().optional(),
});

export const adminListProductsFilterSchema = z.object({
  tab: z.enum(["ALL", "PENDING_REVIEW", "AWAITING_FEE", "ARCHIVED", "PUBLISHED"]).default("ALL"),
  status: productStatusEnumSchema.optional(),
  categoryId: z.string().uuid().optional(),
  condition: z.enum(["NEW", "LIKE_NEW", "GOOD", "FAIR"]).optional(),
  search: z.string().optional(),
  sortBy: z.enum(["newest", "oldest", "price_asc", "price_desc"]).default("newest"),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(10),
});

export const adminUpdateProductStatusSchema = z.object({
  productId: z.string().uuid(),
  status: productStatusEnumSchema,
  notes: z.string().optional(),
});

export const adminBulkProductActionSchema = z.object({
  productIds: z.array(z.string().uuid()).min(1),
  action: z.enum(["APPROVE", "REJECT", "ARCHIVE", "DELETE"]),
  reason: z.string().optional(),
});

export const adminCreateCategorySchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  description: z.string().optional(),
  iconName: z.string().optional(),
  parentId: z.string().uuid().optional(),
  displayOrder: z.number().int().default(0),
});

export const adminUpdateCategorySchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().min(2).optional(),
  description: z.string().optional(),
  iconName: z.string().optional(),
  isActive: z.boolean().optional(),
  displayOrder: z.number().int().optional(),
});

export const adminListEducationalFilterSchema = z.object({
  search: z.string().optional(),
  fieldOfStudy: z.string().optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(10),
});

export const adminModerateEducationalSchema = z.object({
  materialId: z.string().uuid(),
  status: z.enum(["APPROVED", "REJECTED"]),
  notes: z.string().optional(),
});

export const adminCreateProductSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(5),
  categoryId: z.string().uuid(),
  condition: z.enum(["NEW", "LIKE_NEW", "GOOD", "FAIR"]).default("LIKE_NEW"),
  price: z.number().positive(),
  status: productStatusEnumSchema.default("APPROVED"),
  images: z.array(z.string()).default([]),
  institutionId: z.string().uuid().optional(),
  campusId: z.string().uuid().optional(),
  isExchangeEligible: z.boolean().default(false),
});

export const adminUpdateProductDetailsSchema = z.object({
  productId: z.string().uuid(),
  title: z.string().min(3).optional(),
  description: z.string().optional(),
  categoryId: z.string().uuid().optional(),
  condition: z.enum(["NEW", "LIKE_NEW", "GOOD", "FAIR"]).optional(),
  price: z.number().positive().optional(),
  status: productStatusEnumSchema.optional(),
});

export const adminDeleteProductSchema = z.object({
  productId: z.string().uuid(),
});


