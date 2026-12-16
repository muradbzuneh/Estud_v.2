import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protect all /admin routes
  if (pathname.startsWith("/admin")) {
    const sessionToken =
      request.cookies.get("better-auth.session_token")?.value ||
      request.cookies.get("__Secure-better-auth.session_token")?.value;

    const redirectToAdminAuth = () => {
      const authUrl = new URL("/auth", request.url);
      authUrl.searchParams.set("callbackUrl", pathname);
      authUrl.searchParams.set("adminRequired", "true");
      return NextResponse.redirect(authUrl);
    };

    if (!sessionToken) {
      return redirectToAdminAuth();
    }

    try {
      const sessionRes = await fetch(new URL("/api/auth/get-session", request.url), {
        headers: {
          cookie: request.headers.get("cookie") || "",
        },
        cache: "no-store",
      });
      if (!sessionRes.ok) {
        return redirectToAdminAuth();
      }
      const sessionData = (await sessionRes.json()) as {
        user?: { role?: string } | null;
      } | null;
      if (!sessionData?.user || sessionData.user.role !== "admin") {
        return redirectToAdminAuth();
      }
    } catch {
      return redirectToAdminAuth();
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
