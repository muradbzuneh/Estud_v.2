import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter, createTRPCContext } from "@estud/api";
import { createHttpClient } from "@estud/db";

function addCorsHeaders(response: Response): Response {
  response.headers.set("Access-Control-Allow-Origin", "*");
  response.headers.set(
    "Access-Control-Allow-Methods",
    "GET, POST, OPTIONS, PUT, DELETE"
  );
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, Accept, x-trpc-source, Cache-Control"
  );
  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
  response.headers.set("Access-Control-Max-Age", "86400");
  return response;
}

export async function OPTIONS() {
  const res = new Response(null, { status: 204 });
  return addCorsHeaders(res);
}

export const maxDuration = 60;

const handler = async (req: Request) => {
  const response = await fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: async () => {
      const db = createHttpClient();
      return createTRPCContext({ db, req });
    },
    onError({ path, error }) {
      console.error(`[tRPC Error] ${path ?? "<no-path>"}:`, error.message);
    },
  });
  return addCorsHeaders(response);
};

export { handler as GET, handler as POST };
