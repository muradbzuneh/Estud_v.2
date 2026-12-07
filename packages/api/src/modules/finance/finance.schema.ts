import { z } from "zod";

export const paymentChannels = [
  "TELEBIRR",
  "CBE_BIRR",
  "CBE_TRANSFER",
  "AWASH_BIRR",
  "BOA_TRANSFER",
  "CHAPA",
  "TXSURE",
  "OTHER_BANK",
] as const;

export const paymentPurposes = [
  "LISTING_POST_FEE",
  "ORDER_ESCROW",
  "EXCHANGE_FEE",
] as const;

export const submitPaymentEvidenceSchema = z.object({
  paymentId: z.string().uuid(),
  channel: z.enum(paymentChannels),
  bankTransactionReference: z.string().min(1, "Enter valid transaction code"),
  senderAccountOrPhone: z.string().optional(),
  screenshotUrl: z.string().url("Valid screenshot URL required"),
  notes: z.string().optional(),
});

export const adminVerifyPaymentSchema = z.object({
  paymentId: z.string().uuid(),
  verified: z.boolean(),
  rejectionReason: z.string().optional(),
});

export const adminExecutePayoutSchema = z.object({
  orderId: z.string().uuid(),
  payoutChannel: z.enum(paymentChannels),
  sellerAccountNumber: z.string().min(5, "Account number required"),
  sellerAccountName: z.string().min(3, "Account name required"),
  payoutProofUrl: z.string().url().optional(),
  notes: z.string().optional(),
});

export const adminListPaymentsFilterSchema = z.object({
  status: z.enum(["ALL", "PENDING", "SUBMITTED", "VERIFIED", "REJECTED", "REFUNDED"]).default("ALL"),
  purpose: z.enum(["ALL", ...paymentPurposes]).default("ALL"),
  channel: z.enum(paymentChannels).optional(),
  search: z.string().optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(10),
});

export const updatePlatformSettingsSchema = z.object({
  postingFeeType: z.enum(["PERCENTAGE", "FIXED"]),
  postingFeeValue: z.number().min(0),
  escrowFeeType: z.enum(["PERCENTAGE", "FIXED"]),
  escrowFeeValue: z.number().min(0),
  exchangeFeeType: z.enum(["PERCENTAGE", "FIXED"]),
  exchangeFeeValue: z.number().min(0),
  escrowTimeoutHours: z.number().int().min(1).max(720),
  telebirrAccount: z.string().min(3),
  cbeAccount: z.string().min(3),
  autoPublishVerifiedSellers: z.boolean().default(false),
  requireKycForAutoPublish: z.boolean().default(true),
  requireKycForInAppP2P: z.boolean().default(false),
  ocrAutoVerifyEnabled: z.boolean().default(false),
  ocrConfidenceThreshold: z.number().min(0.1).max(1).default(0.85),
  enabledPaymentProviders: z.array(z.string()).min(1).default(["MANUAL_RECEIPT"]),
});

export const adminListPayoutsFilterSchema = z.object({
  status: z.enum(["ALL", "PENDING", "PROCESSING", "COMPLETED", "FAILED", "PAUSED_DISPUTE"]).default("ALL"),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(10),
});

export const syncTxsurePaymentSchema = z.object({
  paymentId: z.string().uuid().optional(),
  sessionId: z.string().min(1).optional(),
});


