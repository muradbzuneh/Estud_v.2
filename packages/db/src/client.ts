import { neon, Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle as drizzleHttp } from "drizzle-orm/neon-http";
import { drizzle as drizzleServerless } from "drizzle-orm/neon-serverless";
import * as schema from "./schema/index";

// Configure resilient fetch wrapper for Neon Serverless queries
// Handles Neon compute idle cold-starts and transient connection timeouts
if (!neonConfig.fetchFunction) {
  neonConfig.fetchFunction = async (input: any, init?: any) => {
    const maxRetries = 4;
    let lastError: any;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fetch(input, {
          ...init,
          cache: "no-store",
        });
      } catch (err: any) {
        lastError = err;
        const errMsg = String(err?.message || err || "").toLowerCase();
        const causeMsg = String(err?.cause?.message || "").toLowerCase();
        const causeCode = err?.cause?.code || err?.code || "";
        const causeName = err?.cause?.name || err?.name || "";

        const isTransient =
          causeName === "ConnectTimeoutError" ||
          causeCode === "UND_ERR_CONNECT_TIMEOUT" ||
          causeCode === "UND_ERR_SOCKET" ||
          causeCode === "UND_ERR_CLOSED" ||
          errMsg.includes("fetch failed") ||
          errMsg.includes("timeout") ||
          errMsg.includes("terminated") ||
          causeMsg.includes("terminated") ||
          errMsg.includes("aborted") ||
          errMsg.includes("econnreset") ||
          errMsg.includes("econnrefused") ||
          errMsg.includes("unable to connect") ||
          causeCode === "ETIMEDOUT" ||
          causeCode === "ECONNRESET" ||
          causeCode === "ECONNREFUSED";

        if (attempt < maxRetries && isTransient) {
          console.warn(
            `[Neon DB] Transient connection issue (${errMsg || causeCode}) on attempt ${attempt + 1}/${maxRetries}. Retrying...`
          );
          await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
          continue;
        }
        throw err;
      }
    }
    throw lastError;
  };
}

export type EstudDatabase = ReturnType<typeof drizzleHttp<typeof schema>>;
export type EstudPoolDatabase = ReturnType<typeof drizzleServerless<typeof schema>>;

let cachedHttpDb: EstudDatabase | null = null;
let cachedPoolDb: EstudPoolDatabase | null = null;

/**
 * HTTP Client: Best for serverless / edge API routes and fast queries
 * Cached singleton to avoid reconnect latency on high-frequency tRPC requests
 */
export function createHttpClient(connectionString?: string): EstudDatabase {
  if (!connectionString && cachedHttpDb) {
    return cachedHttpDb;
  }
  const url = connectionString || process.env.DATABASE_URL;
  if (!url) {
    console.warn(
      "[Estud DB] Warning: DATABASE_URL is not defined. Using fallback client for build-time compilation."
    );
    const fallbackSql = neon("postgresql://build_dummy:build_dummy@ep-dummy.neon.tech/dummy");
    return drizzleHttp(fallbackSql, { schema });
  }
  const sql = neon(url);
  const db = drizzleHttp(sql, { schema });
  if (!connectionString) {
    cachedHttpDb = db;
  }
  return db;
}

/**
 * WebSocket Pool Client: Best for transactions and interactive workflows
 */
export function createPoolClient(connectionString?: string): EstudPoolDatabase {
  if (!connectionString && cachedPoolDb) {
    return cachedPoolDb;
  }
  const url = connectionString || process.env.DATABASE_URL;
  if (!url) {
    console.warn(
      "[Estud DB] Warning: DATABASE_URL is not defined. Using fallback client for build-time compilation."
    );
    const pool = new Pool({ connectionString: "postgresql://build_dummy:build_dummy@ep-dummy.neon.tech/dummy" });
    return drizzleServerless(pool, { schema });
  }
  const pool = new Pool({ connectionString: url });
  const db = drizzleServerless(pool, { schema });
  if (!connectionString) {
    cachedPoolDb = db;
  }
  return db;
}
