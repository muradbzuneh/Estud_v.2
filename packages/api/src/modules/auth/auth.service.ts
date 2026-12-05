import { users, profiles, userCredentials, eq, type EstudDatabase } from "@estud/db";
import type { z } from "zod";
import type { updateProfileSchema, submitCredentialsSchema } from "./auth.schema";

export class AuthService {
  constructor(private db: EstudDatabase) {}

  async getProfile(userId: string) {
    return this.db.query.users.findFirst({
      where: eq(users.id, userId),
      with: {
        profile: {
          with: {
            institution: true,
            campus: true,
            defaultLocation: true,
          },
        },
        credentials: true,
      },
    });
  }

  async getCredentials(userId: string) {
    return this.db.query.userCredentials.findFirst({
      where: eq(userCredentials.userId, userId),
    });
  }

  async submitCredentials(
    userId: string,
    input: z.infer<typeof submitCredentialsSchema>
  ) {
    const hasIdEvidence = Boolean(
      input.studentIdNumber?.trim() ||
        input.nationalIdNumber?.trim() ||
        input.idDocumentUrl?.trim()
    );
    const nextStatus = hasIdEvidence ? "PENDING" : "UNVERIFIED";

    const [saved] = await this.db
      .insert(userCredentials)
      .values({
        userId,
        studentIdNumber: input.studentIdNumber?.trim() || null,
        nationalIdNumber: input.nationalIdNumber?.trim() || null,
        idDocumentUrl: input.idDocumentUrl?.trim() || null,
        idBackUrl: input.idBackUrl?.trim() || null,
        selfieUrl: input.selfieUrl?.trim() || null,
        telegramHandle: input.telegramHandle?.trim() || null,
        whatsappNumber: input.whatsappNumber?.trim() || null,
        payoutChannel: input.payoutChannel || null,
        payoutAccountNumber: input.payoutAccountNumber?.trim() || null,
        payoutAccountName: input.payoutAccountName?.trim() || null,
        kycStatus: nextStatus,
        termsAcceptedAt: input.termsAccepted ? new Date() : null,
      })
      .onConflictDoUpdate({
        target: userCredentials.userId,
        set: {
          studentIdNumber: input.studentIdNumber?.trim() || null,
          nationalIdNumber: input.nationalIdNumber?.trim() || null,
          idDocumentUrl: input.idDocumentUrl?.trim() || null,
          idBackUrl: input.idBackUrl?.trim() || null,
          selfieUrl: input.selfieUrl?.trim() || null,
          telegramHandle: input.telegramHandle?.trim() || null,
          whatsappNumber: input.whatsappNumber?.trim() || null,
          payoutChannel: input.payoutChannel || null,
          payoutAccountNumber: input.payoutAccountNumber?.trim() || null,
          payoutAccountName: input.payoutAccountName?.trim() || null,
          kycStatus: nextStatus,
          termsAcceptedAt: input.termsAccepted ? new Date() : null,
          updatedAt: new Date(),
        },
      })
      .returning();

    return saved;
  }

  async updateProfile(userId: string, input: z.infer<typeof updateProfileSchema>) {
    const [updated] = await this.db
      .insert(profiles)
      .values({
        userId,
        fullName: input.fullName,
        avatarUrl: input.avatarUrl,
        bio: input.bio,
        preferredCity: input.preferredCity,
        institutionId: input.institutionId,
        campusId: input.campusId,
        defaultLocationId: input.defaultLocationId,
      })
      .onConflictDoUpdate({
        target: profiles.userId,
        set: {
          fullName: input.fullName,
          avatarUrl: input.avatarUrl,
          bio: input.bio,
          preferredCity: input.preferredCity,
          institutionId: input.institutionId,
          campusId: input.campusId,
          defaultLocationId: input.defaultLocationId,
          updatedAt: new Date(),
        },
      })
      .returning();

    return updated;
  }
}
