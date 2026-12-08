import { TRPCError } from "@trpc/server";
import { Txsure, TxsureError, type CheckoutSession } from "@txsure/sdk";
import { users, eq, type EstudDatabase } from "@estud/db";

const DEFAULT_TXSURE_URL = "https://txsure.duckdns.org";

let cachedClient: Txsure | null = null;
let cachedKey: string | null = null;
let cachedBaseUrl: string | null = null;

export function getTxsureBaseUrl(): string {
  return (process.env.TXSURE_URL || DEFAULT_TXSURE_URL).trim().replace(/\/+$/, "");
}

export function getAppWebUrl(): string {
  return (
    process.env.APP_WEB_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    "http://localhost:3000"
  )
    .trim()
    .replace(/\/+$/, "");
}

export function isTxsureConfigured(): boolean {
  const key = (process.env.TXSURE_SECRET_KEY || "").trim();
  return key.startsWith("txs_") && key.length >= 8;
}

export function getTxsureClient(): Txsure {
  const secretKey = (process.env.TXSURE_SECRET_KEY || "").trim();
  const baseUrl = getTxsureBaseUrl();

  if (!secretKey || !secretKey.startsWith("txs_") || secretKey.length < 8) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message:
        "TXSure gateway is not configured on the server. Set TXSURE_SECRET_KEY (txs_...) and TXSURE_URL=https://txsure.duckdns.org.",
    });
  }

  if (!cachedClient || cachedKey !== secretKey || cachedBaseUrl !== baseUrl) {
    cachedClient = new Txsure({
      secretKey,
      baseUrl,
      timeoutMs: 30000,
      maxRetries: 2,
    });
    cachedKey = secretKey;
    cachedBaseUrl = baseUrl;
  }

  return cachedClient;
}

/**
 * Lazy-initialized TXSure SDK singleton matching `@txsure/sdk` usage.
 * Safe to import during Next.js static analysis even before env vars are loaded.
 */
export const txsure: Txsure = new Proxy({} as Txsure, {
  get(_target, prop) {
    const client = getTxsureClient() as unknown as Record<PropertyKey, unknown>;
    const value = client[prop];
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export type MappedPaymentChannel =
  | "TELEBIRR"
  | "CBE_BIRR"
  | "CBE_TRANSFER"
  | "AWASH_BIRR"
  | "BOA_TRANSFER"
  | "CHAPA"
  | "TXSURE"
  | "OTHER_BANK";

export function mapTxsureBankCodeToChannel(bankCode?: string | null): MappedPaymentChannel {
  const code = (bankCode || "").toLowerCase().trim();
  if (!code) return "TXSURE";
  if (code.includes("telebirr")) return "TELEBIRR";
  if (code.includes("cbe_birr") || code === "cbebirr") return "CBE_BIRR";
  if (code.includes("cbe")) return "CBE_TRANSFER";
  if (code.includes("awash")) return "AWASH_BIRR";
  if (code.includes("boa") || code.includes("abyssinia")) return "BOA_TRANSFER";
  return "TXSURE";
}

/**
 * Non-blocking user-signup sync: creates (or retrieves) a TXSure Customer (`cst_...`)
 * whenever a new user signs up on Web or Mobile.
 */
export async function syncUserToTxsureCustomer(input: {
  id: string;
  email: string;
  name?: string | null;
  phoneNumber?: string | null;
  role?: string | null;
}): Promise<string | null> {
  if (!isTxsureConfigured()) {
    return null;
  }

  const email = (input.email || `${input.id}@bekise.et`).trim().toLowerCase();
  const name = (input.name || "Bekise Student").trim();
  const phone = input.phoneNumber?.trim() || undefined;
  const note = `Bekise user (${input.role || "student"})`;

  try {
    const existing = await txsure.customers.list({ email, limit: 5 });
    const exactMatch = existing.rows.find(
      (c) => c.externalId === input.id || c.email.toLowerCase() === email
    );
    if (exactMatch) {
      return exactMatch.id;
    }
  } catch {
    // Proceed to create if lookup fails
  }

  try {
    const created = await txsure.customers.create({
      email,
      name,
      phone,
      externalId: input.id,
      note,
    });
    return created.id;
  } catch (err) {
    try {
      const retryList = await txsure.customers.list({ search: email, limit: 5 });
      const found = retryList.rows.find((c) => c.email.toLowerCase() === email);
      if (found) return found.id;
    } catch {
      // Ignore fallback lookup error
    }
    console.warn(
      "[TXSure] Non-fatal error syncing new user to TXSure:",
      err instanceof Error ? err.message : String(err)
    );
    return null;
  }
}

/**
 * Customer-first helper: resolves an Estud/Bekise user into a TXSure Customer (cst_...).
 */
export async function ensureTxsureCustomer(db: EstudDatabase, userId: string): Promise<string> {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    with: { profile: true },
  });

  if (!user) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "User account not found for TXSure customer creation.",
    });
  }

  const email = (user.email || `${user.id}@bekise.et`).trim().toLowerCase();
  const name = (user.profile?.fullName || user.name || "Bekise Student").trim();
  const phone = user.phoneNumber?.trim() || undefined;

  try {
    const existing = await txsure.customers.list({ email, limit: 5 });
    const exactMatch = existing.rows.find(
      (c) => c.externalId === user.id || c.email.toLowerCase() === email
    );
    if (exactMatch) {
      return exactMatch.id;
    }
  } catch {
    // Proceed to create if list lookup fails
  }

  try {
    const created = await txsure.customers.create({
      email,
      name,
      phone,
      externalId: user.id,
      note: `Bekise user (${user.role})`,
    });
    return created.id;
  } catch (err) {
    if (err instanceof TxsureError) {
      try {
        const retryList = await txsure.customers.list({ search: email, limit: 5 });
        const found = retryList.rows.find((c) => c.email.toLowerCase() === email);
        if (found) return found.id;
      } catch {
        // Ignore fallback error
      }
      throw new TRPCError({
        code: err.status === 400 || err.status === 422 ? "BAD_REQUEST" : "INTERNAL_SERVER_ERROR",
        message: `TXSure customer error: ${err.message}`,
      });
    }
    throw err;
  }
}

export interface CreateTxsureCheckoutParams {
  db: EstudDatabase;
  userId: string;
  amount: number;
  paymentId: string;
  paymentReference: string;
  purpose: "ORDER_ESCROW" | "LISTING_POST_FEE" | "EXCHANGE_FEE";
  entityId: string;
  returnPath?: string;
  webBaseUrl?: string;
  metadata?: Record<string, string>;
  idempotencyKey?: string;
}

export async function createTxsureCheckoutSession(
  params: CreateTxsureCheckoutParams
): Promise<CheckoutSession> {
  const amountNum = Number(params.amount);

  if (!Number.isFinite(amountNum) || amountNum <= 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "TXSure checkout requires an amount greater than ETB 0.00.",
    });
  }

  const customerId = await ensureTxsureCustomer(params.db, params.userId);
  const webBase = (params.webBaseUrl && /^https?:\/\//i.test(params.webBaseUrl)
    ? params.webBaseUrl
    : getAppWebUrl()
  )
    .trim()
    .replace(/\/+$/, "");
  const returnPath = params.returnPath || "/activity";
  const nextQuery = returnPath ? `&next=${encodeURIComponent(returnPath)}` : "";

  const successUrl = `${webBase}/checkout/success?status=success&session_id={CHECKOUT_SESSION_ID}&payment_id=${encodeURIComponent(params.paymentId)}${nextQuery}`;
  const cancelUrl = `${webBase}/checkout/cancel?status=canceled&session_id={CHECKOUT_SESSION_ID}&payment_id=${encodeURIComponent(params.paymentId)}${nextQuery}`;

  try {
    return await txsure.checkout.sessions.create(
      {
        customer: customerId,
        amount: amountNum.toFixed(2),
        currency: "ETB",
        successUrl,
        cancelUrl,
        metadata: {
          paymentId: params.paymentId,
          paymentReference: params.paymentReference,
          purpose: params.purpose,
          entityId: params.entityId,
          userId: params.userId,
          ...(params.metadata || {}),
        },
      },
      {
        idempotencyKey:
          params.idempotencyKey || `bekise_${params.purpose}_${params.paymentId}`,
      }
    );
  } catch (err) {
    if (err instanceof TxsureError) {
      throw new TRPCError({
        code: err.status === 400 || err.status === 422 ? "BAD_REQUEST" : "INTERNAL_SERVER_ERROR",
        message: `TXSure checkout failed: ${err.message}`,
      });
    }
    throw err;
  }
}
