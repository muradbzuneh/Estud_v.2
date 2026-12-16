import { TRPCError } from "@trpc/server";

interface BucketEntry {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, BucketEntry>();

/**
 * Simple sliding-window in-memory rate limiter for tRPC mutations.
 * Throws TOO_MANY_REQUESTS when a user exceeds `limit` within `windowMs`.
 */
export function enforceRateLimit(
  key: string,
  limit: number,
  windowMs = 60_000,
  message = "Too many requests. Please wait a moment and try again."
) {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (existing.count >= limit) {
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message,
    });
  }

  existing.count += 1;
}
