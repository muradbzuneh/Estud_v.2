import { TRPCError } from "@trpc/server";
import { users, eq, or, ilike, type EstudDatabase } from "@estud/db";

/**
 * Resolves a fallback or session adminId (such as "usr-admin-master") to a real
 * persisted user record in PostgreSQL so FK constraints on admin/actor columns never fail.
 */
export async function resolveRealAdminId(db: EstudDatabase, adminId: string): Promise<string> {
  if (adminId && adminId !== "usr-admin-master") {
    const exists = await db.query.users.findFirst({
      where: eq(users.id, adminId),
    });
    if (exists) return exists.id;
  }

  const adminUser =
    (await db.query.users.findFirst({
      where: or(
        eq(users.role, "admin"),
        ilike(users.email, "%murad%"),
        ilike(users.email, "%admin%")
      ),
    })) || (await db.query.users.findFirst());

  if (!adminUser) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "No valid user record found in database.",
    });
  }

  return adminUser.id;
}
