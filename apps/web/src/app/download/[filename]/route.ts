import { NextRequest, NextResponse } from "next/server";
import { createHttpClient, auditLogs, desc, eq } from "@estud/db";

const FALLBACK_EAS_APK_URL =
  "https://expo.dev/artifacts/eas/swsdMDwJYpLTG96MfBGBVHVSVVz8K_3EXVc2moHxrQg.apk";

export async function GET(
  _request: NextRequest,
  _context: { params: Promise<{ filename: string }> }
) {
  try {
    const db = createHttpClient();
    const latestLog = await db.query.auditLogs.findFirst({
      where: eq(auditLogs.action, "APP_RELEASE_PUBLISHED"),
      orderBy: [desc(auditLogs.createdAt)],
    });
    const meta = (latestLog?.metadata || {}) as Record<string, unknown>;
    const liveUrl =
      typeof meta.downloadUrl === "string" && meta.downloadUrl.trim().startsWith("http")
        ? meta.downloadUrl.trim()
        : FALLBACK_EAS_APK_URL;

    return NextResponse.redirect(liveUrl, {
      status: 307,
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
    });
  } catch {
    return NextResponse.redirect(FALLBACK_EAS_APK_URL, { status: 307 });
  }
}
