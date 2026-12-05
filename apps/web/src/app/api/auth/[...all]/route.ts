import { auth } from "@estud/api";
import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse, type NextRequest } from "next/server";

const { GET: handleGet, POST: handlePost } = toNextJsHandler(auth.handler);

function withAuthCors(req: NextRequest, res: Response): Response {
  const origin = req.headers.get("origin");
  if (origin) {
    res.headers.set("Access-Control-Allow-Origin", origin);
    res.headers.set("Access-Control-Allow-Credentials", "true");
    res.headers.set("Vary", "Origin");
  } else {
    res.headers.set("Access-Control-Allow-Origin", "*");
  }
  res.headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS, PUT, DELETE");
  res.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, Accept, Cache-Control"
  );
  return res;
}

export const OPTIONS = async (req: NextRequest) => {
  return withAuthCors(req, new NextResponse(null, { status: 204 }));
};

export const GET = async (req: NextRequest) => {
  try {
    const res = await handleGet(req);
    // If Better Auth returned a server error (e.g. Neon cold-start/timeout during get-session),
    // prevent app crash by gracefully falling back to unauthenticated session
    if (res.status >= 500 && req.nextUrl.pathname.endsWith("/get-session")) {
      console.warn("[Auth API] Gracefully handled GET session 500 error (e.g. DB cold start)");
      return withAuthCors(req, NextResponse.json(null, { status: 200 }));
    }
    return withAuthCors(req, res);
  } catch (err) {
    console.warn("[Auth API] Gracefully handled GET session lookup error:", err);
    return withAuthCors(req, NextResponse.json(null, { status: 200 }));
  }
};

export const POST = async (req: NextRequest) => {
  try {
    const res = await handlePost(req);
    return withAuthCors(req, res);
  } catch (err: any) {
    console.error("[Auth API] POST error:", err);
    return withAuthCors(
      req,
      NextResponse.json(
        { error: { message: err?.message || "Authentication request failed", status: 400 } },
        { status: 400 }
      )
    );
  }
};
