import { z } from "zod";
import { auditLogs, desc, eq } from "@estud/db";
import { router, publicProcedure } from "../../core/trpc";
import { recordAuditLog } from "../../core/audit";

export interface CampusBroadcast {
  id: string;
  title: string;
  message: string;
  targetAudience: string;
  priority: "URGENT" | "NORMAL" | "UPDATE";
  createdAt: string;
  authorName: string;
}

export interface AppReleaseInfo {
  version: string;
  versionCode: number;
  releaseDate: string;
  title: string;
  releaseNotes: string[];
  downloadUrl?: string;
  forceUpdate: boolean;
}

const DEFAULT_BROADCASTS: CampusBroadcast[] = [
  {
    id: "bc-update-v250",
    title: "🚀 Official Estud v2.5.0 LiveSync & OTA Edition",
    message:
      "Real-time Buy, Sell, and Exchange Admin activation sync + Over-The-Air instant updates are active.",
    targetAudience: "All Universities & Campuses (Ethiopia Nationwide)",
    priority: "UPDATE",
    createdAt: new Date().toISOString(),
    authorName: "Release Management Desk",
  },
  {
    id: "bc-1",
    title: "AAU 4 Kilo SafeTrade Hub Open for Inspections",
    message:
      "Verified Campus Reps are active at the Science Faculty Safe Desk until 6:00 PM for student SafeTrade inspections.",
    targetAudience: "All Universities & Campuses (Ethiopia Nationwide)",
    priority: "NORMAL",
    createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    authorName: "AAU Campus Operations",
  },
];

let activeRelease: AppReleaseInfo = {
  version: "2.5.0",
  versionCode: 10,
  releaseDate: new Date().toISOString(),
  title: "Estud v2.5.0 Premium UI & Real-Time Marketplace",
  releaseNotes: [
    "New Campus Navy & Signature Orange UI with animated Preloader Splash Screen",
    "Real-Time Sell Activation: Newly listed items require Admin approval before going live",
    "Real-Time Buy & Payment PIN Unlock: Mobile syncs automatically when Admin verifies payment",
    "Real-Time Barter Exchange Proposals: Submit swap offers straight to Admin for activation",
    "Over-The-Air (OTA) & In-App Updates: Apply updates directly inside the app",
  ],
  downloadUrl: undefined,
  forceUpdate: false,
};

const liveBroadcastsStore: CampusBroadcast[] = [...DEFAULT_BROADCASTS];

export const broadcastsRouter = router({
  /**
   * Public procedure for Mobile App and Web Announcement Banners.
   * Hydrates persisted broadcasts from PostgreSQL audit_logs so they survive server restarts.
   */
  listLive: publicProcedure.query(async ({ ctx }) => {
    try {
      const dbBroadcastLogs = await ctx.db.query.auditLogs.findMany({
        where: eq(auditLogs.action, "CAMPUS_BROADCAST_PUBLISHED"),
        orderBy: [desc(auditLogs.createdAt)],
        limit: 10,
      });

      const persisted: CampusBroadcast[] = dbBroadcastLogs
        .map((log) => {
          const meta = (log.metadata || {}) as Record<string, any>;
          if (!meta.title || !meta.message) return null;
          return {
            id: log.targetId || log.id,
            title: String(meta.title),
            message: String(meta.message),
            targetAudience: String(
              meta.targetAudience || "All Universities & Campuses (Ethiopia Nationwide)"
            ),
            priority: (meta.priority as CampusBroadcast["priority"]) || "UPDATE",
            createdAt: log.createdAt.toISOString(),
            authorName: String(meta.authorName || "Campus Admin Desk"),
          };
        })
        .filter((item): item is CampusBroadcast => item !== null);

      const mergedMap = new Map<string, CampusBroadcast>();
      [...persisted, ...liveBroadcastsStore].forEach((b) => {
        if (!mergedMap.has(b.id)) {
          mergedMap.set(b.id, b);
        }
      });

      return Array.from(mergedMap.values())
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 10);
    } catch {
      return liveBroadcastsStore.slice(0, 10);
    }
  }),

  /**
   * Public procedure for Mobile App to check latest version & OTA/APK release status.
   * Reads latest published release from PostgreSQL audit_logs first so updates persist.
   */
  getLatestRelease: publicProcedure.query(async ({ ctx }) => {
    try {
      const latestLog = await ctx.db.query.auditLogs.findFirst({
        where: eq(auditLogs.action, "APP_RELEASE_PUBLISHED"),
        orderBy: [desc(auditLogs.createdAt)],
      });

      if (latestLog && latestLog.metadata) {
        const meta = latestLog.metadata as Record<string, any>;
        if (meta.version && meta.title) {
          return {
            version: String(meta.version),
            versionCode: Number(meta.versionCode || activeRelease.versionCode),
            releaseDate: latestLog.createdAt.toISOString(),
            title: String(meta.title),
            releaseNotes: Array.isArray(meta.releaseNotes)
              ? meta.releaseNotes.map(String)
              : activeRelease.releaseNotes,
            downloadUrl: meta.downloadUrl ? String(meta.downloadUrl) : undefined,
            forceUpdate: Boolean(meta.forceUpdate),
          } satisfies AppReleaseInfo;
        }
      }
    } catch {
      // Fallback to in-memory activeRelease
    }
    return activeRelease;
  }),

  /**
   * Admin procedure to publish/bump app release version and notify all mobile apps (OTA by default, optional APK link)
   */
  publishRelease: publicProcedure
    .input(
      z.object({
        version: z.string().min(1),
        versionCode: z.number().int().positive().default(10),
        title: z.string().min(3),
        releaseNotes: z.array(z.string()).min(1),
        downloadUrl: z.string().url().optional().or(z.literal("")),
        forceUpdate: z.boolean().default(false),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const cleanUrl = input.downloadUrl?.trim() ? input.downloadUrl.trim() : undefined;
      activeRelease = {
        version: input.version.replace(/^v/i, "").trim(),
        versionCode: input.versionCode,
        releaseDate: new Date().toISOString(),
        title: input.title.trim(),
        releaseNotes: input.releaseNotes,
        downloadUrl: cleanUrl,
        forceUpdate: input.forceUpdate,
      };

      const updateBroadcast: CampusBroadcast = {
        id: "bc-update-" + Date.now().toString(36),
        title: `🚀 New Estud v${activeRelease.version} Update Available`,
        message: `${activeRelease.title} — Open Check for Updates inside your app to apply immediately.`,
        targetAudience: "All Universities & Campuses (Ethiopia Nationwide)",
        priority: "URGENT",
        createdAt: new Date().toISOString(),
        authorName: "Release Management Desk",
      };
      liveBroadcastsStore.unshift(updateBroadcast);

      try {
        await recordAuditLog({
          db: ctx.db,
          actorId: ctx.user?.id,
          action: "APP_RELEASE_PUBLISHED",
          targetType: "system",
          targetId: `release-${activeRelease.version}`,
          metadata: { ...activeRelease },
        });

        await recordAuditLog({
          db: ctx.db,
          actorId: ctx.user?.id,
          action: "CAMPUS_BROADCAST_PUBLISHED",
          targetType: "system",
          targetId: updateBroadcast.id,
          metadata: { ...updateBroadcast },
        });
      } catch {
        // Logging resilience
      }

      return activeRelease;
    }),

  /**
   * Admin procedure to send real-time announcements
   */
  create: publicProcedure
    .input(
      z.object({
        title: z.string().min(3, "Title must be at least 3 characters"),
        message: z.string().min(5, "Message must be at least 5 characters"),
        targetAudience: z
          .string()
          .default("All Universities & Campuses (Ethiopia Nationwide)"),
        priority: z.enum(["URGENT", "NORMAL", "UPDATE"]).default("UPDATE"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const newBroadcast: CampusBroadcast = {
        id: "bc-" + Date.now().toString(36),
        title: input.title.trim(),
        message: input.message.trim(),
        targetAudience: input.targetAudience,
        priority: input.priority,
        createdAt: new Date().toISOString(),
        authorName: "Campus Admin Desk",
      };

      liveBroadcastsStore.unshift(newBroadcast);

      try {
        await recordAuditLog({
          db: ctx.db,
          actorId: ctx.user?.id,
          action: "CAMPUS_BROADCAST_PUBLISHED",
          targetType: "system",
          targetId: newBroadcast.id,
          metadata: { ...newBroadcast },
        });
      } catch {
        // Logging resilience
      }

      return newBroadcast;
    }),
});
