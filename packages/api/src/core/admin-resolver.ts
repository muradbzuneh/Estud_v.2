import { TRPCError } from "@trpc/server";
import { users, eq, type EstudDatabase } from "@estud/db";

/**
 * Verifies that the given adminId corresponds to a real persisted user in PostgreSQL.
 */
export async function resolveRealAdminId(db: EstudDatabase, adminId: string): Promise<string> {
  if (!adminId) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authenticated administrator ID is required.",
    });
  }

  const adminUser = await db.query.users.findFirst({
    where: eq(users.id, adminId),
  });

  if (!adminUser) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authenticated administrator account was not found.",
    });
  }

  return adminUser.id;
}

/**
 * Verifies that the given userId corresponds to a real persisted user in PostgreSQL.
 */
export async function resolveRealStudentId(db: EstudDatabase, candidateId?: string | null): Promise<string> {
  if (!candidateId) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required. Please sign in.",
    });
  }

  const studentUser = await db.query.users.findFirst({
    where: eq(users.id, candidateId),
  });

  if (!studentUser) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authenticated student account was not found.",
    });
  }

  return studentUser.id;
}
