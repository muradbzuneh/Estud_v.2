import { TRPCError } from "@trpc/server";
import {
  lostFoundReports,
  lostFoundImages,
  recoveryClaims,
  campuses,
  notifications,
  users,
  eq,
  and,
  or,
  inArray,
  ilike,
  desc,
  sql,
  type EstudDatabase,
} from "@estud/db";
import { recordAuditLog } from "../../core/audit";
import { resolveRealAdminId, resolveRealStudentId } from "../../core/admin-resolver";
import { cloudinary } from "../../core/cloudinary";
import type { z } from "zod";
import type {
  listLostFoundSchema,
  createLostFoundReportSchema,
  submitRecoveryClaimSchema,
  adminReviewClaimSchema,
  adminListLostFoundFilterSchema,
  adminAnnounceFoundSchema,
  adminUpdateLostFoundStatusSchema,
} from "./lost-found.schema";

const DEFAULT_LF_PLACEHOLDER =
  "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205482/estud/products/gm1mw2kvp0cdxfh0e6ib.jpg";

export class LostFoundService {
  constructor(private db: EstudDatabase) {}

  /**
   * Public feed: ONLY returns Admin-approved Lost & Found reports (OPEN or CLAIM_SUBMITTED).
   * Pending or Rejected items never appear publicly until approved by Admin.
   */
  async list(input: z.infer<typeof listLostFoundSchema>) {
    const conditions = [inArray(lostFoundReports.status, ["OPEN", "CLAIM_SUBMITTED"])];
    if (input.type) {
      conditions.push(eq(lostFoundReports.type, input.type));
    }
    if (input.institutionId) {
      conditions.push(eq(lostFoundReports.institutionId, input.institutionId));
    }
    if (input.campusId) {
      conditions.push(eq(lostFoundReports.campusId, input.campusId));
    }
    if (input.category) {
      conditions.push(eq(lostFoundReports.category, input.category));
    }
    return this.db.query.lostFoundReports.findMany({
      where: and(...conditions),
      limit: input.limit,
      orderBy: [desc(lostFoundReports.createdAt)],
      columns: {
        privateOwnershipMark: false,
        contactPhone: false,
        contactTelegram: false,
      },
      with: {
        images: true,
        institution: true,
        campus: true,
        location: true,
      },
    });
  }

  /**
   * Mobile / Student feed: returns the student's own submitted Lost & Found notices (including PENDING_APPROVAL and REJECTED)
   */
  async listMyReports(candidateId?: string) {
    const reporterId = await resolveRealStudentId(this.db, candidateId);
    return this.db.query.lostFoundReports.findMany({
      where: eq(lostFoundReports.reporterId, reporterId),
      limit: 30,
      orderBy: [desc(lostFoundReports.createdAt)],
      with: {
        images: true,
        campus: true,
      },
    });
  }

  async createReport(
    candidateReporterId: string | undefined,
    input: z.infer<typeof createLostFoundReportSchema>,
    initialStatus: "PENDING_APPROVAL" | "OPEN" = "PENDING_APPROVAL"
  ) {
    const reporterId =
      initialStatus === "OPEN"
        ? await resolveRealAdminId(this.db, candidateReporterId || "")
        : await resolveRealStudentId(this.db, candidateReporterId);

    const reportNumber = `EST-LF-${Date.now().toString(36).toUpperCase()}`;

    // Resolve campus if campusName is passed
    let campusId = input.campusId;
    let institutionId = input.institutionId;
    if (!campusId && input.campusName) {
      const rawName = input.campusName.trim();
      const afterDash = rawName.includes("–")
        ? rawName.split("–").slice(1).join("–").trim()
        : rawName.includes(" - ")
        ? rawName.split(" - ").slice(1).join(" - ").trim()
        : rawName;
      const cleanCampusQuery = afterDash.split("(")[0].trim();
      if (cleanCampusQuery) {
        const campusMatch = await this.db.query.campuses.findFirst({
          where: ilike(campuses.name, `%${cleanCampusQuery}%`),
        });
        if (campusMatch) {
          campusId = campusMatch.id;
          institutionId = campusMatch.institutionId;
        }
      }
    }

    // Format ISO date safely for Postgres `date` column
    const parsedDate =
      /^\d{4}-\d{2}-\d{2}$/.test(input.approximateDate)
        ? input.approximateDate
        : new Date().toISOString().slice(0, 10);

    const fullDescriptionParts = [input.description.trim()];
    if (input.locationDetail?.trim()) {
      fullDescriptionParts.push(`Location: ${input.locationDetail.trim()}`);
    }

    const [report] = await this.db
      .insert(lostFoundReports)
      .values({
        reportNumber,
        reporterId,
        type: input.type,
        title: input.title.trim(),
        description: fullDescriptionParts.join(" • "),
        privateOwnershipMark: input.privateOwnershipMark?.trim() || null,
        contactPhone: input.contactPhone?.trim() || null,
        contactTelegram: input.contactTelegram?.trim() || null,
        category: input.category,
        approximateDate: parsedDate,
        institutionId,
        campusId,
        locationId: input.locationId,
        status: initialStatus,
      })
      .returning();

    if (input.imageUrls && input.imageUrls.length > 0) {
      const processedUrls: string[] = [];
      for (const img of input.imageUrls) {
        if (img && (img.startsWith("data:") || img.length > 500)) {
          try {
            const up = await cloudinary.uploader.upload(img, {
              folder: "estud/lost-found",
              timeout: 12000,
              transformation: [{ width: 900, crop: "limit", quality: "auto" }],
            });
            processedUrls.push(up.secure_url);
          } catch {
            processedUrls.push(DEFAULT_LF_PLACEHOLDER);
          }
        } else if (img) {
          processedUrls.push(img);
        }
      }
      if (processedUrls.length > 0) {
        await this.db.insert(lostFoundImages).values(
          processedUrls.map((url) => ({
            reportId: report.id,
            imageUrl: url,
          }))
        );
      }
    }

    await recordAuditLog({
      db: this.db,
      actorId: reporterId,
      action: initialStatus === "OPEN" ? "LOST_FOUND_PUBLISHED_BY_ADMIN" : "LOST_FOUND_SUBMITTED_FOR_APPROVAL",
      targetType: "product",
      targetId: report.id,
      metadata: { type: input.type, title: input.title, status: initialStatus },
    });

    return report;
  }

  async submitClaim(candidateClaimantId: string | undefined, input: z.infer<typeof submitRecoveryClaimSchema>) {
    const claimantId = await resolveRealStudentId(this.db, candidateClaimantId);

    const report = await this.db.query.lostFoundReports.findFirst({
      where: eq(lostFoundReports.id, input.reportId),
    });

    if (!report) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Lost & Found report not found." });
    }

    if (report.status !== "OPEN" && report.status !== "CLAIM_SUBMITTED") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "This report is not open for recovery claims.",
      });
    }

    if (report.reporterId === claimantId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "You cannot submit a recovery claim on your own report.",
      });
    }

    const proofText = input.claimantContact?.trim()
      ? `${input.privateProofDescription.trim()} (Contact: ${input.claimantContact.trim()})`
      : input.privateProofDescription.trim();

    const [claim] = await this.db
      .insert(recoveryClaims)
      .values({
        reportId: input.reportId,
        claimantId,
        privateProofDescription: proofText,
        proofAttachmentUrl: input.proofAttachmentUrl,
        status: "PENDING",
      })
      .returning();

    await this.db
      .update(lostFoundReports)
      .set({ status: "CLAIM_SUBMITTED", updatedAt: new Date() })
      .where(eq(lostFoundReports.id, input.reportId));

    return claim;
  }

  async closeMyReport(reporterId: string, reportId: string) {
    const report = await this.db.query.lostFoundReports.findFirst({
      where: eq(lostFoundReports.id, reportId),
    });
    if (!report) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Lost & Found report not found." });
    }
    if (report.reporterId !== reporterId) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "You can only close your own Lost & Found report.",
      });
    }
    const [updated] = await this.db
      .update(lostFoundReports)
      .set({ status: "CLOSED", updatedAt: new Date() })
      .where(eq(lostFoundReports.id, reportId))
      .returning();

    await recordAuditLog({
      db: this.db,
      actorId: reporterId,
      action: "LOST_FOUND_CLOSED_BY_REPORTER",
      targetType: "product",
      targetId: reportId,
    });

    return updated;
  }

  async adminReviewClaim(adminId: string, input: z.infer<typeof adminReviewClaimSchema>) {
    const resolvedAdminId = await resolveRealAdminId(this.db, adminId);
    const claim = await this.db.query.recoveryClaims.findFirst({
      where: eq(recoveryClaims.id, input.claimId),
    });

    if (!claim) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Claim not found." });
    }

    const status = input.accept ? "ACCEPTED" : "REJECTED";

    await this.db
      .update(recoveryClaims)
      .set({
        status,
        reviewedByAdminId: resolvedAdminId,
        reviewNotes: input.reviewNotes,
        reviewedAt: new Date(),
      })
      .where(eq(recoveryClaims.id, claim.id));

    if (input.accept) {
      await this.db
        .update(recoveryClaims)
        .set({
          status: "REJECTED",
          reviewedByAdminId: resolvedAdminId,
          reviewNotes: "Another recovery claim was accepted for this item.",
          reviewedAt: new Date(),
        })
        .where(
          and(
            eq(recoveryClaims.reportId, claim.reportId),
            eq(recoveryClaims.status, "PENDING")
          )
        );

      await this.db
        .update(lostFoundReports)
        .set({ status: "VERIFIED_RECOVERED", updatedAt: new Date() })
        .where(eq(lostFoundReports.id, claim.reportId));
    } else {
      const remainingPending = await this.db.query.recoveryClaims.findFirst({
        where: and(
          eq(recoveryClaims.reportId, claim.reportId),
          eq(recoveryClaims.status, "PENDING")
        ),
      });
      await this.db
        .update(lostFoundReports)
        .set({
          status: remainingPending ? "CLAIM_SUBMITTED" : "OPEN",
          updatedAt: new Date(),
        })
        .where(eq(lostFoundReports.id, claim.reportId));
    }

    try {
      await this.db.insert(notifications).values({
        userId: claim.claimantId,
        title: input.accept ? "Lost & Found Claim Approved" : "Lost & Found Claim Declined",
        body: input.accept
          ? `Your ownership proof was accepted. Visit the Campus Desk to collect your item.`
          : `Claim declined: ${input.reviewNotes || "Ownership details did not match."}`,
        type: "LOST_FOUND",
        data: { reportId: claim.reportId, claimId: claim.id, status },
      });
    } catch {}

    await recordAuditLog({
      db: this.db,
      actorId: resolvedAdminId,
      action: "RECOVERY_CLAIM_REVIEWED",
      targetType: "product",
      targetId: claim.id,
      metadata: { status },
    });

    return { status };
  }

  async findMatches(reportId: string) {
    const report = await this.db.query.lostFoundReports.findFirst({
      where: eq(lostFoundReports.id, reportId),
    });

    if (!report) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Lost & Found report not found." });
    }

    const targetType = report.type === "LOST" ? "FOUND" : "LOST";
    const candidates = await this.db.query.lostFoundReports.findMany({
      where: and(
        eq(lostFoundReports.type, targetType),
        inArray(lostFoundReports.status, ["OPEN", "CLAIM_SUBMITTED"])
      ),
      limit: 50,
      orderBy: [desc(lostFoundReports.createdAt)],
      columns: {
        privateOwnershipMark: false,
        contactPhone: false,
        contactTelegram: false,
      },
      with: {
        images: true,
        campus: true,
      },
    });

    const tokens = report.title
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 3);

    const scored = candidates
      .map((c) => {
        let score = 0;
        if (report.campusId && c.campusId === report.campusId) score += 3;
        if (c.category.toLowerCase() === report.category.toLowerCase()) score += 2;
        const hay = `${c.title} ${c.description}`.toLowerCase();
        for (const tok of tokens) {
          if (hay.includes(tok)) score += 2;
        }
        return { report: c, score };
      })
      .filter((entry) => entry.score >= 2)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    return scored.map((s) => ({ ...s.report, matchScore: s.score }));
  }

  async adminAnnounceFound(adminId: string, input: z.infer<typeof adminAnnounceFoundSchema>) {
    const resolvedAdminId = await resolveRealAdminId(this.db, adminId);

    let deliveredCount = 0;
    if (input.broadcastTarget === "SPECIFIC_USER" && input.targetUserId) {
      await this.db.insert(notifications).values({
        userId: input.targetUserId,
        title: "Lost & Found Desk Alert",
        body: `${input.announcementMessage} (Handover: ${input.handoverStation})`,
        type: "LOST_FOUND",
        data: { reportId: input.reportId, handoverStation: input.handoverStation },
      });
      deliveredCount = 1;
    } else if (input.broadcastTarget === "ALL_CAMPUS") {
      const activeUsers = await this.db.query.users.findMany({
        where: eq(users.isActive, true),
        columns: { id: true },
        limit: 500,
      });
      if (activeUsers.length > 0) {
        await this.db.insert(notifications).values(
          activeUsers.map((u) => ({
            userId: u.id,
            title: "Campus Lost & Found Notice",
            body: `${input.announcementMessage} (Station: ${input.handoverStation})`,
            type: "LOST_FOUND",
            data: { reportId: input.reportId, handoverStation: input.handoverStation },
          }))
        );
        deliveredCount = activeUsers.length;
      }
    }

    await recordAuditLog({
      db: this.db,
      actorId: resolvedAdminId,
      action: "LOST_FOUND_ANNOUNCEMENT_BROADCAST",
      targetType: "product",
      targetId: input.reportId,
      metadata: {
        broadcastTarget: input.broadcastTarget,
        targetUserId: input.targetUserId,
        targetUserContact: input.targetUserContact,
        handoverStation: input.handoverStation,
        announcementMessage: input.announcementMessage,
        deliveredCount,
      },
    });

    return {
      success: true,
      broadcastTarget: input.broadcastTarget,
      deliveredCount,
      deliveredAt: new Date().toISOString(),
      handoverStation: input.handoverStation,
      message: `Announcement delivered to ${deliveredCount} student(s).`,
    };
  }

  async adminUpdateStatus(adminId: string, input: z.infer<typeof adminUpdateLostFoundStatusSchema>) {
    const resolvedAdminId = await resolveRealAdminId(this.db, adminId);
    const report = await this.db.query.lostFoundReports.findFirst({
      where: eq(lostFoundReports.id, input.reportId),
    });

    await this.db
      .update(lostFoundReports)
      .set({ status: input.status, updatedAt: new Date() })
      .where(eq(lostFoundReports.id, input.reportId));

    if (report?.reporterId && (input.status === "OPEN" || input.status === "REJECTED")) {
      try {
        await this.db.insert(notifications).values({
          userId: report.reporterId,
          title:
            input.status === "OPEN"
              ? "Lost & Found Notice Approved"
              : "Lost & Found Notice Rejected",
          body:
            input.status === "OPEN"
              ? `"${report.title}" (${report.reportNumber}) is now live on the Campus Lost & Found Desk.`
              : `"${report.title}" was rejected: ${input.adminNotes || "Insufficient verification details."}`,
          type: "LOST_FOUND",
          data: { reportId: report.id, status: input.status, notes: input.adminNotes },
        });
      } catch {}
    }

    await recordAuditLog({
      db: this.db,
      actorId: resolvedAdminId,
      action: "LOST_FOUND_STATUS_UPDATED",
      targetType: "product",
      targetId: input.reportId,
      metadata: { status: input.status, adminNotes: input.adminNotes },
    });

    return { success: true, status: input.status };
  }

  /**
   * Admin: List all campus Lost & Found items and submitted recovery claims
   */
  async adminList(input: z.infer<typeof adminListLostFoundFilterSchema>) {
    const conditions = [];

    if (input.type !== "ALL") {
      conditions.push(eq(lostFoundReports.type, input.type as any));
    }
    if (input.status !== "ALL") {
      conditions.push(eq(lostFoundReports.status, input.status as any));
    }
    if (input.search && input.search.trim().length > 0) {
      const q = `%${input.search.trim()}%`;
      conditions.push(
        or(
          ilike(lostFoundReports.title, q),
          ilike(lostFoundReports.description, q),
          ilike(lostFoundReports.reportNumber, q)
        )!
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (input.page - 1) * input.pageSize;

    const [items, totalRes] = await Promise.all([
      this.db.query.lostFoundReports.findMany({
        where: whereClause,
        limit: input.pageSize,
        offset,
        orderBy: [desc(lostFoundReports.createdAt)],
        with: {
          reporter: { with: { profile: true } },
          images: true,
          claims: { with: { claimant: { with: { profile: true } } } },
          institution: true,
          campus: true,
        },
      }),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(lostFoundReports)
        .where(whereClause),
    ]);

    const total = totalRes[0]?.count ?? 0;

    return {
      items,
      total,
      page: input.page,
      pageSize: input.pageSize,
      totalPages: Math.ceil(total / input.pageSize),
    };
  }
}
