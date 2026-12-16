import { pgTable, text, timestamp, uuid, index } from "drizzle-orm/pg-core";
import { orders, exchanges } from "./orders";
import { users } from "./users";

/**
 * In-app order & exchange meetup messages (keeps student phone numbers private)
 */
export const tradeMessages = pgTable(
  "trade_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id").references(() => orders.id, { onDelete: "cascade" }),
    exchangeId: uuid("exchange_id").references(() => exchanges.id, { onDelete: "cascade" }),
    senderId: text("sender_id")
      .references(() => users.id, { onDelete: "restrict" })
      .notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_trade_messages_order_id").on(table.orderId),
    index("idx_trade_messages_exchange_id").on(table.exchangeId),
  ]
);
