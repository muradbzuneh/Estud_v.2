CREATE TYPE "public"."fee_type" AS ENUM('PERCENTAGE', 'FIXED');--> statement-breakpoint
CREATE TYPE "public"."kyc_status" AS ENUM('UNVERIFIED', 'PENDING', 'VERIFIED', 'REJECTED');--> statement-breakpoint
CREATE TYPE "public"."payment_provider" AS ENUM('MANUAL_RECEIPT', 'CHAPA', 'TELEBIRR_API', 'CBE_API', 'OCR_AUTO');--> statement-breakpoint
CREATE TYPE "public"."payment_purpose" AS ENUM('LISTING_POST_FEE', 'ORDER_ESCROW', 'EXCHANGE_FEE');--> statement-breakpoint
ALTER TYPE "public"."lost_found_status" ADD VALUE IF NOT EXISTS 'PENDING_APPROVAL' BEFORE 'OPEN';--> statement-breakpoint
ALTER TYPE "public"."lost_found_status" ADD VALUE IF NOT EXISTS 'REJECTED' BEFORE 'CLOSED';--> statement-breakpoint
ALTER TYPE "public"."payment_channel" ADD VALUE IF NOT EXISTS 'CHAPA' BEFORE 'OTHER_BANK';--> statement-breakpoint
ALTER TYPE "public"."product_status" ADD VALUE IF NOT EXISTS 'ACCEPTED_AWAITING_FEE' BEFORE 'APPROVED';--> statement-breakpoint
ALTER TYPE "public"."product_status" ADD VALUE IF NOT EXISTS 'FEE_SUBMITTED' BEFORE 'APPROVED';--> statement-breakpoint
CREATE TABLE "user_credentials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"student_id_number" text,
	"national_id_number" text,
	"id_document_url" text,
	"id_back_url" text,
	"selfie_url" text,
	"telegram_handle" text,
	"whatsapp_number" text,
	"payout_channel" "payment_channel",
	"payout_account_number" text,
	"payout_account_name" text,
	"kyc_status" "kyc_status" DEFAULT 'UNVERIFIED' NOT NULL,
	"rejection_reason" text,
	"reviewed_by_admin_id" text,
	"reviewed_at" timestamp with time zone,
	"terms_accepted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_credentials_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "platform_settings" (
	"id" text PRIMARY KEY NOT NULL,
	"posting_fee_type" "fee_type" DEFAULT 'PERCENTAGE' NOT NULL,
	"posting_fee_value" numeric(12, 2) DEFAULT '5.00' NOT NULL,
	"escrow_fee_type" "fee_type" DEFAULT 'PERCENTAGE' NOT NULL,
	"escrow_fee_value" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"exchange_fee_type" "fee_type" DEFAULT 'PERCENTAGE' NOT NULL,
	"exchange_fee_value" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"escrow_timeout_hours" integer DEFAULT 48 NOT NULL,
	"telebirr_account" text DEFAULT '0911 234 567 (Estud Merchant)' NOT NULL,
	"cbe_account" text DEFAULT '1000 4589 1234 5 (Estud Escrow)' NOT NULL,
	"auto_publish_verified_sellers" boolean DEFAULT false NOT NULL,
	"require_kyc_for_auto_publish" boolean DEFAULT true NOT NULL,
	"require_kyc_for_in_app_p2p" boolean DEFAULT false NOT NULL,
	"ocr_auto_verify_enabled" boolean DEFAULT false NOT NULL,
	"ocr_confidence_threshold" numeric(5, 4) DEFAULT '0.8500' NOT NULL,
	"enabled_payment_providers" jsonb DEFAULT '["MANUAL_RECEIPT"]'::jsonb NOT NULL,
	"updated_by_admin_id" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "commission_rate" SET DEFAULT '0.0000';--> statement-breakpoint
ALTER TABLE "lost_found_reports" ALTER COLUMN "status" SET DEFAULT 'PENDING_APPROVAL';--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "posting_fee_type" "fee_type" DEFAULT 'PERCENTAGE' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "posting_fee_value" numeric(12, 2) DEFAULT '5.00' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "posting_fee_paid_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "auto_published" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "seller_contact_phone" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "seller_contact_handle" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "show_seller_contact" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "allow_in_app_p2p" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "terms_accepted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "valuations" ADD COLUMN "fee_type" "fee_type" DEFAULT 'PERCENTAGE' NOT NULL;--> statement-breakpoint
ALTER TABLE "valuations" ADD COLUMN "fee_value" numeric(12, 2) DEFAULT '5.00' NOT NULL;--> statement-breakpoint
ALTER TABLE "exchanges" ADD COLUMN "fee_type" "fee_type" DEFAULT 'PERCENTAGE' NOT NULL;--> statement-breakpoint
ALTER TABLE "exchanges" ADD COLUMN "fee_value" numeric(12, 2) DEFAULT '0.00' NOT NULL;--> statement-breakpoint
ALTER TABLE "exchanges" ADD COLUMN "admin_notes" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "fee_type" "fee_type" DEFAULT 'PERCENTAGE' NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "fee_value" numeric(12, 2) DEFAULT '0.00' NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "seller_handover_confirmed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "buyer_receipt_confirmed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "terms_accepted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "commission_records" ADD COLUMN "product_id" uuid;--> statement-breakpoint
ALTER TABLE "commission_records" ADD COLUMN "fee_source" "payment_purpose" DEFAULT 'LISTING_POST_FEE' NOT NULL;--> statement-breakpoint
ALTER TABLE "commission_records" ADD COLUMN "fee_type" "fee_type" DEFAULT 'PERCENTAGE' NOT NULL;--> statement-breakpoint
ALTER TABLE "payment_evidence" ADD COLUMN "ocr_extracted_reference" text;--> statement-breakpoint
ALTER TABLE "payment_evidence" ADD COLUMN "ocr_extracted_amount" numeric(12, 2);--> statement-breakpoint
ALTER TABLE "payment_evidence" ADD COLUMN "ocr_confidence" numeric(5, 4);--> statement-breakpoint
ALTER TABLE "payment_evidence" ADD COLUMN "ocr_provider" text;--> statement-breakpoint
ALTER TABLE "payment_evidence" ADD COLUMN "ocr_raw_payload" jsonb;--> statement-breakpoint
ALTER TABLE "payment_evidence" ADD COLUMN "verification_method" text DEFAULT 'MANUAL_ADMIN' NOT NULL;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "product_id" uuid;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "payer_id" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "purpose" "payment_purpose" DEFAULT 'ORDER_ESCROW' NOT NULL;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "provider" "payment_provider" DEFAULT 'MANUAL_RECEIPT' NOT NULL;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "gateway_checkout_url" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "gateway_transaction_id" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "gateway_metadata" jsonb;--> statement-breakpoint
ALTER TABLE "user_credentials" ADD CONSTRAINT "user_credentials_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_credentials" ADD CONSTRAINT "user_credentials_reviewed_by_admin_id_users_id_fk" FOREIGN KEY ("reviewed_by_admin_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_settings" ADD CONSTRAINT "platform_settings_updated_by_admin_id_users_id_fk" FOREIGN KEY ("updated_by_admin_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_user_credentials_user_id" ON "user_credentials" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_user_credentials_kyc_status" ON "user_credentials" USING btree ("kyc_status");--> statement-breakpoint
ALTER TABLE "commission_records" ADD CONSTRAINT "commission_records_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_payer_id_users_id_fk" FOREIGN KEY ("payer_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_commission_product_id" ON "commission_records" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "idx_payments_product_id" ON "payments" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "idx_payments_purpose" ON "payments" USING btree ("purpose");