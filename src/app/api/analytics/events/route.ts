import { NextResponse } from "next/server";
import { z } from "zod";
import { createHash } from "crypto";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { getClientIp } from "@/lib/rateLimiter";

const eventSchema = z.object({
  path: z
    .string()
    .trim()
    .min(1, "Path required")
    .max(200, "Path is too long"),
  pageType: z
    .string()
    .trim()
    .min(1)
    .max(48)
    .optional(),
});

const SALT = process.env.ANALYTICS_SALT || "jobpilot-analytics";

function inferRouteGroup(path: string) {
  if (path === "/" || path.startsWith("/landing")) return "landing";
  if (path.startsWith("/dashboard")) return "dashboard";
  if (path.startsWith("/profile")) return "profile";
  if (path.startsWith("/login") || path.startsWith("/register")) return "auth";
  if (path.startsWith("/api")) return "api";
  return "app";
}

function hashIp(ip: string | null | undefined) {
  if (!ip || ip === "unknown") return null;
  return createHash("sha256").update(`${SALT}:${ip}`).digest("hex");
}

export async function POST(req: Request) {
  try {
    const payload = await req.json().catch(() => ({}));
    const parsed = eventSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid analytics payload", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const session = await getSession();
    const ipHash = hashIp(getClientIp(req));
    const userAgent = req.headers.get("user-agent")?.slice(0, 200) ?? null;
    const referrer = req.headers.get("referer")?.slice(0, 200) ?? null;

    await db.analyticsEvent.create({
      data: {
        path: parsed.data.path,
        routeGroup: parsed.data.pageType || inferRouteGroup(parsed.data.path),
        sessionId: session?.id ?? null,
        userId: session?.userId ?? null,
        userAgent,
        referrer,
        ipHash,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("ANALYTICS_EVENT_ERROR:", err);
    return NextResponse.json({ error: "Failed to record analytics event" }, { status: 500 });
  }
}
