import { Webhooks, type WebhookEvent } from "@txsure/sdk";
import { createHttpClient } from "@estud/db";
import { FinanceService } from "../modules/finance/finance.service";

let cachedSecret: string | null = null;
let cachedHandler: ReturnType<Webhooks["createHandler"]> | null = null;

function getWebhookHandler(secret: string) {
  if (cachedHandler && cachedSecret === secret) {
    return cachedHandler;
  }

  const webhooks = new Webhooks();
  cachedSecret = secret;
  cachedHandler = webhooks.createHandler({
    secret,
    toleranceSeconds: 300,

    "payment.submitted": async (event: WebhookEvent) => {
      const db = createHttpClient();
      const finance = new FinanceService(db);
      const data = event.data as Record<string, unknown>;
      const payment = await finance.findPaymentForTxsureEvent(data);
      if (!payment) {
        console.warn("[TXSure Webhook] payment.submitted: matching payment not found", data);
        return;
      }
      await finance.handleTxsureSubmitted(payment.id, data);
    },

    "payment.approved": async (event: WebhookEvent) => {
      const db = createHttpClient();
      const finance = new FinanceService(db);
      const data = event.data as Record<string, unknown>;
      const payment = await finance.findPaymentForTxsureEvent(data);
      if (!payment) {
        console.warn("[TXSure Webhook] payment.approved: matching payment not found", data);
        return;
      }

      await finance.settleVerifiedPayment(payment.id, "txsure-webhook", {
        bankCode: typeof data.bankCode === "string" ? data.bankCode : null,
        transactionRef:
          typeof data.transactionRef === "string"
            ? data.transactionRef
            : typeof data.reference === "string"
            ? data.reference
            : null,
        receiptUrl:
          typeof data.receiptUrl === "string"
            ? data.receiptUrl
            : typeof data.screenshotUrl === "string"
            ? data.screenshotUrl
            : null,
        gatewayTransactionId:
          typeof data.paymentId === "string" ? data.paymentId : payment.gatewayTransactionId,
        gatewayMetadata: {
          txsureEventId: event.id,
          txsureStatus: "approved",
          reference: data.reference,
          bankCode: data.bankCode,
          transactionRef: data.transactionRef,
          payerAccountLast4: data.payerAccountLast4,
          receiptUrl: data.receiptUrl,
        },
      });
    },

    "payment.rejected": async (event: WebhookEvent) => {
      const db = createHttpClient();
      const finance = new FinanceService(db);
      const data = event.data as Record<string, unknown>;
      const payment = await finance.findPaymentForTxsureEvent(data);
      if (!payment) {
        console.warn("[TXSure Webhook] payment.rejected: matching payment not found", data);
        return;
      }

      const reason =
        typeof data.reason === "string" && data.reason.trim()
          ? data.reason.trim()
          : typeof data.rejectionReason === "string" && data.rejectionReason.trim()
          ? data.rejectionReason.trim()
          : "Payment rejected during TXSure verification.";

      await finance.rejectSubmittedPayment(payment.id, "txsure-webhook", reason, {
        gatewayTransactionId:
          typeof data.paymentId === "string" ? data.paymentId : payment.gatewayTransactionId || undefined,
        gatewayMetadata: {
          txsureEventId: event.id,
          txsureStatus: "rejected",
          reason,
        },
      });
    },

    "payment.canceled": async (event: WebhookEvent) => {
      const db = createHttpClient();
      const finance = new FinanceService(db);
      const data = event.data as Record<string, unknown>;
      const payment = await finance.findPaymentForTxsureEvent(data);
      if (payment) {
        await finance.handleTxsureExpiredOrCanceled(payment.id, "canceled");
      }
    },

    "payment.expired": async (event: WebhookEvent) => {
      const db = createHttpClient();
      const finance = new FinanceService(db);
      const data = event.data as Record<string, unknown>;
      const payment = await finance.findPaymentForTxsureEvent(data);
      if (payment) {
        await finance.handleTxsureExpiredOrCanceled(payment.id, "expired");
      }
    },

    onError: (err) => {
      console.error("[TXSure Webhook] Error:", err.message);
    },
  });

  return cachedHandler;
}

/**
 * Handles incoming TXSure webhook POST requests using raw body bytes
 * for HMAC-SHA256 verification (supports Next.js App Router and Bun HTTP server).
 */
export async function handleTxsureWebhookRequest(request: Request): Promise<Response> {
  const secret = (process.env.TXSURE_WEBHOOK_SECRET || "").trim();
  if (!secret) {
    console.error("[TXSure Webhook] Missing TXSURE_WEBHOOK_SECRET environment variable.");
    return new Response(
      JSON.stringify({ error: "TXSURE_WEBHOOK_SECRET is not configured on the server." }),
      {
        status: 503,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  const handler = getWebhookHandler(secret);
  return handler.fetch(request);
}
