import { auditLogs, and, eq, inArray, type EstudDatabase } from "@estud/db";

export const ACTIVITY_RETENTION_DAYS = 7;
export const ACTIVITY_RETENTION_MS = ACTIVITY_RETENTION_DAYS * 24 * 60 * 60 * 1000;

interface RetentionOptions<T extends { id: string }> {
  db: EstudDatabase;
  items: T[];
  actorId?: string | null;
  targetType: "product" | "order";
  backupAction: string;
  isDecided: (item: T) => boolean;
  getDecidedAt: (item: T) => Date | string | number | null | undefined;
  buildBackupSnapshot: (item: T) => Record<string, unknown>;
  onExpired?: (expiredItems: T[]) => Promise<void>;
}

/**
 * Keeps approved/rejected/completed cards in Activity for 1 week (7 days),
 * backs up expired entries to audit_logs once, and removes them from the Activity feed.
 */
export const ACTIVITY_DISMISS_ACTIONS = {
  LISTING: "CUSTOMER_DISMISSED_LISTING",
  BUYER_ORDER: "CUSTOMER_DISMISSED_BUYER_ORDER",
  SELLER_ORDER: "CUSTOMER_DISMISSED_SELLER_ORDER",
  EXCHANGE: "CUSTOMER_DISMISSED_EXCHANGE",
} as const;

export const PENDING_LISTING_STATUSES = new Set([
  "DRAFT",
  "PENDING_VALUATION",
  "VALUED",
  "ACCEPTED_AWAITING_FEE",
  "FEE_SUBMITTED",
]);

export const PENDING_ORDER_STATUSES = new Set([
  "REQUESTED",
  "SELLER_ACCEPTED",
  "PAYMENT_PENDING",
  "PAYMENT_SUBMITTED",
  "PAYMENT_VERIFIED",
  "IN_DELIVERY",
  "DISPUTED",
]);

export const PENDING_EXCHANGE_STATUSES = new Set([
  "PROPOSED",
  "ACCEPTED",
  "PAYMENT_PENDING",
  "FEE_CONFIRMED",
  "HANDOVER_SCHEDULED",
  "DISPUTED",
]);

export function isListingPending(status: string): boolean {
  return PENDING_LISTING_STATUSES.has(status);
}

export function isOrderPending(status: string, latestPaymentStatus?: string | null): boolean {
  if (latestPaymentStatus === "REJECTED") return false;
  return PENDING_ORDER_STATUSES.has(status);
}

export function isExchangePending(status: string): boolean {
  return PENDING_EXCHANGE_STATUSES.has(status);
}

export async function getDismissedActivityIds(
  db: EstudDatabase,
  actorId: string,
  action: string
): Promise<Set<string>> {
  const rows = await db
    .select({ targetId: auditLogs.targetId })
    .from(auditLogs)
    .where(and(eq(auditLogs.actorId, actorId), eq(auditLogs.action, action)));
  return new Set(rows.map((r) => r.targetId));
}

export async function dismissActivityIds(
  db: EstudDatabase,
  actorId: string,
  action: string,
  targetType: "product" | "order",
  targetIds: string[]
): Promise<number> {
  if (targetIds.length === 0) return 0;
  const existing = await getDismissedActivityIds(db, actorId, action);
  const toInsert = targetIds.filter((id) => !existing.has(id));
  if (toInsert.length === 0) return 0;

  await db.insert(auditLogs).values(
    toInsert.map((id) => ({
      actorId,
      action,
      targetType,
      targetId: id,
      metadata: { dismissedAt: new Date().toISOString() },
    }))
  );
  return toInsert.length;
}

export async function filterAndBackupExpiredActivity<T extends { id: string }>(
  opts: RetentionOptions<T>
): Promise<T[]> {
  const cutoff = Date.now() - ACTIVITY_RETENTION_MS;
  const active: T[] = [];
  const expired: T[] = [];

  for (const item of opts.items) {
    if (!opts.isDecided(item)) {
      active.push(item);
      continue;
    }
    const rawTs = opts.getDecidedAt(item);
    const ts = rawTs ? new Date(rawTs).getTime() : Date.now();
    if (!Number.isNaN(ts) && ts < cutoff) {
      expired.push(item);
    } else {
      active.push(item);
    }
  }

  if (expired.length > 0) {
    try {
      const expiredIds = expired.map((e) => e.id);
      const existingBackups = await opts.db
        .select({ targetId: auditLogs.targetId })
        .from(auditLogs)
        .where(
          and(
            eq(auditLogs.action, opts.backupAction),
            inArray(auditLogs.targetId, expiredIds)
          )
        );
      const alreadyBackedUp = new Set(existingBackups.map((b) => b.targetId));
      const toBackup = expired.filter((item) => !alreadyBackedUp.has(item.id));

      if (toBackup.length > 0) {
        await opts.db.insert(auditLogs).values(
          toBackup.map((item) => ({
            actorId: opts.actorId || null,
            action: opts.backupAction,
            targetType: opts.targetType,
            targetId: item.id,
            metadata: {
              ...opts.buildBackupSnapshot(item),
              retentionDays: ACTIVITY_RETENTION_DAYS,
              backedUpAt: new Date().toISOString(),
            },
          }))
        );
      }

      if (opts.onExpired) {
        await opts.onExpired(expired);
      }
    } catch (err) {
      console.warn(`[ActivityRetention] Backup note for ${opts.backupAction}:`, err);
    }
  }

  return active;
}
