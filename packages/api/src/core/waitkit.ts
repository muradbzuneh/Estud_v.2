import crypto from "crypto";
import { WaitKit, DEFAULT_BASE_URL } from "waitkit";
import { createHttpClient } from "@estud/db";
import { recordAuditLog } from "./audit";
import { sendTelegramNewUserAlert } from "./telegram";

export interface WaitkitJoinInput {
  email: string;
  name?: string;
  source?: string;
  metadata?: Record<string, unknown>;
}

export interface WaitkitJoinResult {
  success: boolean;
  email: string;
  message: string;
}

export function getWaitkitConfig() {
  const apiKey = process.env.WAITKIT_API_KEY?.trim() || "";
  const projectSlug =
    process.env.WAITKIT_PROJECT_SLUG?.trim() ||
    process.env.NEXT_PUBLIC_WAITKIT_PROJECT_SLUG?.trim() ||
    "bekise";
  const baseUrl = (process.env.WAITKIT_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const webhookSecret = process.env.WAITKIT_WEBHOOK_SECRET?.trim() || "";

  return {
    apiKey,
    projectSlug,
    baseUrl,
    webhookSecret,
    configured: Boolean(apiKey),
  };
}

/**
 * Fetches total WaitKit waitlist subscriber count using the official WaitKit SDK
 * (safe to call server-side per WaitKit SDK docs).
 */
export async function getWaitkitSubscriberCount(): Promise<{
  count: number;
  configured: boolean;
  projectSlug: string;
}> {
  const { apiKey, projectSlug, baseUrl, configured } = getWaitkitConfig();
  if (!configured) {
    return { count: 0, configured: false, projectSlug };
  }

  try {
    const wk = new WaitKit({
      apiKey,
      projectSlug,
      baseUrl,
    });
    const count = await wk.subscribers.count();
    return { count: Number(count || 0), configured: true, projectSlug };
  } catch (err) {
    console.warn("[WaitKit] Failed to fetch subscriber count:", err);
    return { count: 0, configured: true, projectSlug };
  }
}

/**
 * Submits a waitlist signup to WaitKit REST API (`POST /v1/waitlist/:slug/join`)
 * using the server-side `WAITKIT_API_KEY`.
 */
export async function joinWaitkitWaitlist(
  input: WaitkitJoinInput,
  forwardHeaders?: { userAgent?: string | null; forwardedFor?: string | null }
): Promise<WaitkitJoinResult> {
  const { apiKey, projectSlug, baseUrl, configured } = getWaitkitConfig();
  if (!configured) {
    throw new Error("WaitKit API key is not configured on the server.");
  }

  const email = input.email.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Please enter a valid email address.");
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };
  if (forwardHeaders?.userAgent) {
    headers["User-Agent"] = forwardHeaders.userAgent;
  }
  if (forwardHeaders?.forwardedFor) {
    headers["X-Forwarded-For"] = forwardHeaders.forwardedFor;
  }

  const res = await fetch(`${baseUrl}/v1/waitlist/${encodeURIComponent(projectSlug)}/join`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      email,
      ...(input.name?.trim() ? { name: input.name.trim() } : {}),
      source: input.source?.trim() || "bekise-web",
      ...(input.metadata ? { metadata: input.metadata } : {}),
    }),
  });

  const json = (await res.json().catch(() => null)) as {
    status?: string;
    message?: string;
    data?: { email?: string };
  } | null;

  if (!res.ok || json?.status === "error") {
    throw new Error(json?.message || "Could not join waitlist. Please try again.");
  }

  return {
    success: true,
    email: json?.data?.email || email,
    message: json?.message || "Thank you for joining the Bekise waitlist!",
  };
}

function verifyWaitkitHmacSignature(
  rawBody: string,
  providedSignature: string | null,
  secret: string
): boolean {
  if (!providedSignature) return false;
  const cleanProvided = providedSignature.replace(/^sha256=/i, "").trim();
  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  const a = Buffer.from(cleanProvided, "utf8");
  const b = Buffer.from(expectedHex, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Handles incoming WaitKit webhook events (`POST /api/webhooks/waitkit`).
 * Verifies HMAC signature when `WAITKIT_WEBHOOK_SECRET` is configured and logs events to auditLogs.
 */
export async function handleWaitkitWebhookRequest(req: Request): Promise<Response> {
  const rawBody = await req.text();
  const { webhookSecret } = getWaitkitConfig();

  if (webhookSecret) {
    const signatureHeader =
      req.headers.get("x-waitkit-signature") ||
      req.headers.get("webhook-signature") ||
      req.headers.get("x-signature");

    if (!verifyWaitkitHmacSignature(rawBody, signatureHeader, webhookSecret)) {
      return new Response(
        JSON.stringify({ ok: false, error: "Invalid WaitKit webhook signature." }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : {};
  } catch {
    return new Response(
      JSON.stringify({ ok: false, error: "Invalid JSON webhook payload." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const eventName = String(payload.event || payload.type || "waitkit.event");
  const data = (payload.data as Record<string, unknown>) || {};
  const subscriberEmail = typeof data.email === "string" ? data.email : undefined;
  const subscriberName = typeof data.name === "string" ? data.name : undefined;

  if (subscriberEmail) {
    await sendTelegramNewUserAlert({
      name: subscriberName,
      email: subscriberEmail,
      source: typeof data.source === "string" ? data.source : `waitkit:${eventName}`,
    });
  }

  try {
    const db = createHttpClient();
    await recordAuditLog({
      db,
      action: "WAITKIT_WEBHOOK_RECEIVED",
      targetType: "system",
      targetId: subscriberEmail || eventName,
      metadata: {
        event: eventName,
        email: subscriberEmail,
        source: data.source,
        timestamp: payload.timestamp || new Date().toISOString(),
      },
    });
  } catch (err) {
    console.warn("[WaitKit Webhook] Failed to record audit log:", err);
  }

  return new Response(
    JSON.stringify({
      ok: true,
      received: true,
      event: eventName,
    }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
}
