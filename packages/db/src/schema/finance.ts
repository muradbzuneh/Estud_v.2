import {
  pgTable,
  text,
  timestamp,
  uuid,
  numeric,
  integer,
  boolean,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import {
  paymentChannelEnum,
  paymentStatusEnum,
  paymentPurposeEnum,
  paymentProviderEnum,
  feeTypeEnum,
  evidenceVerificationStatusEnum,
  commissionStatusEnum,
  payoutStatusEnum,
  refundStatusEnum,
} from "./enums";
import { users } from "./users";
import { products } from "./products";
import { orders, exchanges } from "./orders";

/**
 * 20b. Platform Settings & Customizable Fee Engine (Singleton row: id = "default")
 * Designed to scale from Beta manual verification to future KYC auto-publish, Chapa/Telebirr APIs, and Receipt OCR.
 */
export const platformSettings = pgTable("platform_settings", {
  id: text("id").primaryKey(), // "default"
  postingFeeType: feeTypeEnum("posting_fee_type").default("PERCENTAGE").notNull(),
  postingFeeValue: numeric("posting_fee_value", { precision: 12, scale: 2 })
    .default("5.00")
    .notNull(),
  escrowFeeType: feeTypeEnum("escrow_fee_type").default("PERCENTAGE").notNull(),
  escrowFeeValue: numeric("escrow_fee_value", { precision: 12, scale: 2 })
    .default("0.00")
    .notNull(),
  exchangeFeeType: feeTypeEnum("exchange_fee_type").default("PERCENTAGE").notNull(),
  exchangeFeeValue: numeric("exchange_fee_value", { precision: 12, scale: 2 })
    .default("0.00")
    .notNull(),
  escrowTimeoutHours: integer("escrow_timeout_hours").default(48).notNull(),
  telebirrAccount: text("telebirr_account")
    .default("0911 234 567 (Bekise Merchant)")
    .notNull(),
  cbeAccount: text("cbe_account")
    .default("1000 4589 1234 5 (Bekise Escrow)")
    .notNull(),
  // Scalable Future Automation & Gateway Controls (disabled by default in Beta)
  autoPublishVerifiedSellers: boolean("auto_publish_verified_sellers")
    .default(false)
    .notNull(),
  requireKycForAutoPublish: boolean("require_kyc_for_auto_publish")
    .default(true)
    .notNull(),
  requireKycForInAppP2P: boolean("require_kyc_for_in_app_p2p")
    .default(false)
    .notNull(),
  ocrAutoVerifyEnabled: boolean("ocr_auto_verify_enabled")
    .default(false)
    .notNull(),
  ocrConfidenceThreshold: numeric("ocr_confidence_threshold", {
    precision: 5,
    scale: 4,
  })
    .default("0.8500")
    .notNull(),
  enabledPaymentProviders: jsonb("enabled_payment_providers")
    .$type<string[]>()
    .default(["MANUAL_RECEIPT"])
    .notNull(),
  updatedByAdminId: text("updated_by_admin_id").references(() => users.id, {
    onDelete: "set null",
  }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * 21. Payments (Entity 17 in SRS) — Supports Order Escrow, Listing Posting Fees & Exchange Fees
 */
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "restrict",
    }),
    orderId: uuid("order_id").references(() => orders.id, {
      onDelete: "restrict",
    }),
    exchangeId: uuid("exchange_id").references(() => exchanges.id, {
      onDelete: "restrict",
    }),
    payerId: text("payer_id").references(() => users.id, {
      onDelete: "set null",
    }),
    purpose: paymentPurposeEnum("purpose").default("ORDER_ESCROW").notNull(),
    provider: paymentProviderEnum("provider").default("MANUAL_RECEIPT").notNull(),
    paymentReference: text("payment_reference").notNull().unique(), // e.g. EST-PAY-2026-0001
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    channel: paymentChannelEnum("channel").notNull(), // TELEBIRR, CBE_BIRR, CBE_TRANSFER, CHAPA, etc.
    status: paymentStatusEnum("status").default("PENDING").notNull(),
    receivingAccountNumber: text("receiving_account_number").notNull(), // Official Estud Bank/Telebirr Account
    gatewayCheckoutUrl: text("gateway_checkout_url"),
    gatewayTransactionId: text("gateway_transaction_id"),
    gatewayMetadata: jsonb("gateway_metadata"),

    confirmedByAdminId: text("confirmed_by_admin_id").references(
      () => users.id,
      { onDelete: "set null" }
    ),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_payments_reference").on(table.paymentReference),
    index("idx_payments_product_id").on(table.productId),
    index("idx_payments_order_id").on(table.orderId),
    index("idx_payments_purpose").on(table.purpose),
    index("idx_payments_status").on(table.status),
    index("idx_payments_channel").on(table.channel),
  ]
);

/**
 * 22. Payment Evidence (Entity 18 in SRS)
 */
export const paymentEvidence = pgTable(
  "payment_evidence",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    paymentId: uuid("payment_id")
      .references(() => payments.id, { onDelete: "cascade" })
      .notNull(),
    uploaderId: text("uploader_id")
      .references(() => users.id, { onDelete: "restrict" })
      .notNull(),
    bankTransactionReference: text("bank_transaction_reference").notNull(), // SMS txn ID or CBE reference
    senderAccountOrPhone: text("sender_account_or_phone"),
    screenshotUrl: text("screenshot_url").notNull(), // Private secure storage
    notes: text("notes"),

    verificationStatus: evidenceVerificationStatusEnum("verification_status")
      .default("PENDING")
      .notNull(),
    verifiedByAdminId: text("verified_by_admin_id").references(
      () => users.id,
      { onDelete: "set null" }
    ),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    rejectionReason: text("rejection_reason"),

    // Future Receipt OCR / Vision (Google Lens-style) Extraction Fields
    ocrExtractedReference: text("ocr_extracted_reference"),
    ocrExtractedAmount: numeric("ocr_extracted_amount", { precision: 12, scale: 2 }),
    ocrConfidence: numeric("ocr_confidence", { precision: 5, scale: 4 }),
    ocrProvider: text("ocr_provider"),
    ocrRawPayload: jsonb("ocr_raw_payload"),
    verificationMethod: text("verification_method").default("MANUAL_ADMIN").notNull(),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_payment_evidence_payment_id").on(table.paymentId),
    index("idx_payment_evidence_status").on(table.verificationStatus),
    index("idx_payment_evidence_bank_ref").on(table.bankTransactionReference),
  ]
);

/**
 * 23. Commission Records (Entity 19 in SRS)
 */
export const commissionRecords = pgTable(
  "commission_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "restrict",
    }),
    orderId: uuid("order_id").references(() => orders.id, {
      onDelete: "restrict",
    }),
    exchangeId: uuid("exchange_id").references(() => exchanges.id, {
      onDelete: "restrict",
    }),
    feeSource: paymentPurposeEnum("fee_source")
      .default("LISTING_POST_FEE")
      .notNull(),
    feeType: feeTypeEnum("fee_type").default("PERCENTAGE").notNull(),
    itemApprovedValue: numeric("item_approved_value", {
      precision: 12,
      scale: 2,
    }).notNull(),
    commissionRate: numeric("commission_rate", { precision: 5, scale: 4 })
      .default("0.0500")
      .notNull(), // 5% default or 0 if fixed
    commissionEarned: numeric("commission_earned", {
      precision: 12,
      scale: 2,
    }).notNull(),
    status: commissionStatusEnum("status").default("ACCRUED").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_commission_product_id").on(table.productId),
    index("idx_commission_order_id").on(table.orderId),
    index("idx_commission_status").on(table.status),
  ]
);

/**
 * 24. Seller Payouts (Entity 20 in SRS)
 */
export const sellerPayouts = pgTable(
  "seller_payouts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .references(() => orders.id, { onDelete: "restrict" })
      .notNull()
      .unique(),
    sellerId: text("seller_id")
      .references(() => users.id, { onDelete: "restrict" })
      .notNull(),
    payoutReference: text("payout_reference").notNull().unique(), // EST-PO-2026-0001
    payableAmount: numeric("payable_amount", {
      precision: 12,
      scale: 2,
    }).notNull(), // 100% of approved item value
    payoutChannel: paymentChannelEnum("payout_channel").notNull(),
    sellerAccountNumber: text("seller_account_number").notNull(),
    sellerAccountName: text("seller_account_name").notNull(),
    status: payoutStatusEnum("status").default("PENDING").notNull(),

    processedByAdminId: text("processed_by_admin_id").references(
      () => users.id,
      { onDelete: "set null" }
    ),
    payoutProofUrl: text("payout_proof_url"),
    notes: text("notes"),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_payouts_reference").on(table.payoutReference),
    index("idx_payouts_seller_id").on(table.sellerId),
    index("idx_payouts_status").on(table.status),
  ]
);

/**
 * 25. Refunds (Entity 21 in SRS)
 */
export const refunds = pgTable(
  "refunds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id").references(() => orders.id, {
      onDelete: "restrict",
    }),
    exchangeId: uuid("exchange_id").references(() => exchanges.id, {
      onDelete: "restrict",
    }),
    paymentId: uuid("payment_id")
      .references(() => payments.id, { onDelete: "restrict" })
      .notNull(),
    buyerId: text("buyer_id")
      .references(() => users.id, { onDelete: "restrict" })
      .notNull(),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    reason: text("reason").notNull(),
    refundChannel: paymentChannelEnum("refund_channel").notNull(),
    refundReference: text("refund_reference"),
    proofUrl: text("proof_url"),
    status: refundStatusEnum("status").default("INITIATED").notNull(),
    approvedByAdminId: text("approved_by_admin_id").references(
      () => users.id,
      { onDelete: "set null" }
    ),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_refunds_order_id").on(table.orderId),
    index("idx_refunds_payment_id").on(table.paymentId),
    index("idx_refunds_status").on(table.status),
  ]
);
