import { z } from "zod";

export const createPurchaseRequestSchema = z.object({
  productId: z.string().uuid(),
  termsAccepted: z.boolean().default(true),
});

export const checkoutWithEscrowSchema = z.object({
  productId: z.string(),
  channel: z.enum([
    "TELEBIRR",
    "CBE_BIRR",
    "CBE_TRANSFER",
    "AWASH_BIRR",
    "BOA_TRANSFER",
    "CHAPA",
    "TXSURE",
    "OTHER_BANK",
  ]).default("TELEBIRR"),
  bankTransactionReference: z.string().min(1, "Please enter your bank or mobile transaction reference code"),
  screenshotUrl: z.string().optional(),
  senderAccountOrPhone: z.string().optional(),
  notes: z.string().optional(),
  termsAccepted: z.boolean().default(true),
});

export const initiateTxsureEscrowSchema = z.object({
  productId: z.string(),
  returnPath: z.string().optional(),
  webBaseUrl: z.string().url().optional(),
  termsAccepted: z.boolean().default(true),
});

export const confirmP2PHandoverSchema = z.object({
  orderId: z.string().min(1),
  role: z.enum(["BUYER", "SELLER"]),
  handoverPin: z.string().optional(),
});

export const sellerRespondOrderSchema = z.object({
  orderId: z.string().uuid(),
  accept: z.boolean(),
  rejectionReason: z.string().optional(),
});

export const orderStatuses = [
  "REQUESTED",
  "SELLER_ACCEPTED",
  "SELLER_REJECTED",
  "PAYMENT_PENDING",
  "PAYMENT_SUBMITTED",
  "PAYMENT_VERIFIED",
  "IN_DELIVERY",
  "DELIVERED",
  "COMPLETED",
  "CANCELLED",
  "DISPUTED",
  "REFUNDED",
] as const;

export const adminListOrdersFilterSchema = z.object({
  status: z.enum(["ALL", ...orderStatuses]).default("ALL"),
  search: z.string().optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(10),
});

export const adminUpdateOrderStatusSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum(orderStatuses),
  notes: z.string().optional(),
});

