import { z } from "zod";

export const proposeExchangeSchema = z.object({
  offeredProductId: z.string().uuid(),
  requestedProductId: z.string().uuid(),
});

export const respondExchangeSchema = z.object({
  exchangeId: z.string().uuid(),
  accept: z.boolean(),
});

export const adminListExchangesFilterSchema = z.object({
  status: z.enum([
    "ALL",
    "PROPOSED",
    "ACCEPTED",
    "PAYMENT_PENDING",
    "FEE_CONFIRMED",
    "HANDOVER_SCHEDULED",
    "HANDOVER_COMPLETED",
    "REJECTED",
    "COMPLETED",
    "CANCELLED",
    "DISPUTED",
  ]).default("ALL"),
  search: z.string().optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(10),
});

export const adminModerateExchangeSchema = z.object({
  exchangeId: z.string().uuid(),
  status: z.enum([
    "PROPOSED",
    "ACCEPTED",
    "PAYMENT_PENDING",
    "FEE_CONFIRMED",
    "HANDOVER_SCHEDULED",
    "HANDOVER_COMPLETED",
    "REJECTED",
    "COMPLETED",
    "CANCELLED",
    "DISPUTED",
  ]),
  feeType: z.enum(["PERCENTAGE", "FIXED"]).optional(),
  feeValue: z.number().min(0).optional(),
  notes: z.string().optional(),
});

export const submitExchangeFeeSchema = z.object({
  exchangeId: z.string().uuid(),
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
  bankTransactionReference: z.string().min(2),
  screenshotUrl: z.string().optional(),
  senderAccountOrPhone: z.string().optional(),
  notes: z.string().optional(),
});

export const initiateExchangeFeeCheckoutSchema = z.object({
  exchangeId: z.string().uuid(),
  returnPath: z.string().optional(),
  webBaseUrl: z.string().url().optional(),
});
