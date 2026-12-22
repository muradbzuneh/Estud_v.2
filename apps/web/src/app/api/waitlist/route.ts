import { NextResponse } from "next/server";
import { getWaitkitSubscriberCount, joinWaitkitWaitlist } from "@estud/api";

export const maxDuration = 30;

export async function GET() {
  const stats = await getWaitkitSubscriberCount();
  return NextResponse.json(stats, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      email?: string;
      name?: string;
      campus?: string;
      source?: string;
    };

    const result = await joinWaitkitWaitlist(
      {
        email: body.email || "",
        name: body.name,
        source: body.source || "bekise-web",
        metadata: body.campus ? { campus: body.campus } : undefined,
      },
      {
        userAgent: req.headers.get("user-agent"),
        forwardedFor: req.headers.get("x-forwarded-for"),
      }
    );

    const stats = await getWaitkitSubscriberCount();

    return NextResponse.json(
      {
        ...result,
        count: stats.count,
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to join waitlist.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
