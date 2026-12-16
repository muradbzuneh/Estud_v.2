ALTER TYPE "public"."payment_channel" ADD VALUE 'TXSURE' BEFORE 'OTHER_BANK';--> statement-breakpoint
ALTER TYPE "public"."payment_provider" ADD VALUE 'TXSURE' BEFORE 'CHAPA';--> statement-breakpoint
CREATE TABLE "trade_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid,
	"exchange_id" uuid,
	"sender_id" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "platform_settings" ALTER COLUMN "telebirr_account" SET DEFAULT '0911 234 567 (Bekise Merchant)';--> statement-breakpoint
ALTER TABLE "platform_settings" ALTER COLUMN "cbe_account" SET DEFAULT '1000 4589 1234 5 (Bekise Escrow)';--> statement-breakpoint
ALTER TABLE "lost_found_reports" ADD COLUMN "private_ownership_mark" text;--> statement-breakpoint
ALTER TABLE "lost_found_reports" ADD COLUMN "contact_phone" text;--> statement-breakpoint
ALTER TABLE "lost_found_reports" ADD COLUMN "contact_telegram" text;--> statement-breakpoint
ALTER TABLE "trade_messages" ADD CONSTRAINT "trade_messages_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trade_messages" ADD CONSTRAINT "trade_messages_exchange_id_exchanges_id_fk" FOREIGN KEY ("exchange_id") REFERENCES "public"."exchanges"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trade_messages" ADD CONSTRAINT "trade_messages_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_trade_messages_order_id" ON "trade_messages" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "idx_trade_messages_exchange_id" ON "trade_messages" USING btree ("exchange_id");