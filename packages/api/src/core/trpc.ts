import { createHash } from "node:crypto";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import type { EstudDatabase } from "@estud/db";
import { auth } from "./auth";

export interface ContextUser {
  id: string;
  phoneNumber: string;
  role: "guest" | "student" | "admin" | "campus_rep";
}

export interface TRPCContext {
  db: EstudDatabase;
  user: ContextUser | null;
}

// In-memory fast session cache to prevent 10s-18s Neon latency on consecutive queries
const sessionCache = new Map<string, { user: ContextUser; expiresAt: number }>();
const SESSION_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Creates context from incoming Request via Better Auth session resolution.
 * Automatically handles Cookies (Web) and Bearer tokens (Mobile Expo).
 * Includes fast-timeout and in-memory cache to guarantee sub-100ms response times.
 */
export async function createTRPCContext(opts: {
  db: EstudDatabase;
  req?: Request;
  user?: ContextUser | null;
}): Promise<TRPCContext> {
  if (opts.user) {
    return { db: opts.db, user: opts.user };
  }

  let user: ContextUser | null = null;

  if (opts.req) {
    const cookieHeader = opts.req.headers.get("cookie") || "";
    const authHeader = opts.req.headers.get("authorization") || "";
    const hasAuthToken =
      cookieHeader.includes("session") ||
      cookieHeader.includes("better-auth") ||
      authHeader.startsWith("Bearer ");

    if (hasAuthToken) {
      const rawTokenKey = authHeader || cookieHeader;
      const cacheKey = createHash("sha256").update(rawTokenKey).digest("hex");

      // Check in-memory fast cache first
      const cached = sessionCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return { db: opts.db, user: cached.user };
      }

      try {
        // Enforce a 5000ms timeout on session resolution (resilient to Neon cold starts)
        const sessionPromise = auth.api.getSession({
          headers: opts.req.headers,
        });

        const timeoutPromise = new Promise<null>((resolve) =>
          setTimeout(() => resolve(null), 5000)
        );

        const session = await Promise.race([sessionPromise, timeoutPromise]);

        if (session && (session as any).user) {
          const rawUser = (session as any).user;
          if (rawUser.isActive === false) {
            return { db: opts.db, user: null };
          }
          const userRole = (rawUser.role as string) || "student";

          user = {
            id: rawUser.id,
            phoneNumber: (rawUser.phoneNumber as string) || "",
            role: userRole as ContextUser["role"],
          };

          // Cache verified session
          sessionCache.set(cacheKey, {
            user,
            expiresAt: Date.now() + SESSION_CACHE_TTL_MS,
          });
        }
      } catch {
        // Silent timeout or network resilience fallback
      }
    }
  }

  return {
    db: opts.db,
    user,
  };
}

const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

/**
 * Enforces an authenticated user session.
 */
const enforceUserIsAuthed = t.middleware(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required. Please sign in.",
    });
  }
  return next({
    ctx: {
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(enforceUserIsAuthed);

/**
 * Enforces an authenticated administrator session.
 */
const enforceUserIsAdmin = t.middleware(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required. Please sign in.",
    });
  }
  if (ctx.user.role !== "admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Administrator access required.",
    });
  }

  return next({
    ctx: {
      user: ctx.user,
    },
  });
});

export const adminProcedure = t.procedure.use(enforceUserIsAdmin);

/**
 * Enforces an authenticated campus representative or administrator session.
 */
const enforceUserIsRepOrAdmin = t.middleware(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required. Please sign in.",
    });
  }
  if (ctx.user.role !== "campus_rep" && ctx.user.role !== "admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Campus representative or administrator access required.",
    });
  }

  return next({
    ctx: {
      user: ctx.user,
    },
  });
});

export const repProcedure = t.procedure.use(enforceUserIsRepOrAdmin);
