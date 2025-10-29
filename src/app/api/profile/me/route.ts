export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { CacheKeys, CacheTTL, getCachedJSON, setCachedJSON } from "@/lib/cache";

export async function GET() {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const cacheKey = CacheKeys.profileSnapshot(sess.userId);
    const cached = await getCachedJSON<any>(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    const user = await db.user.findUnique({
      where: { id: sess.userId },
      include: {
        profile: {
          include: {
            projects: true,
            blogs: true,
            recommendations: true,
            defaultResume: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const payload = {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        profile: user.profile,
      },
    };

    await setCachedJSON(cacheKey, payload, CacheTTL.userSnapshot);
    return NextResponse.json(payload);
  } catch (err: any) {
    console.error("PROFILE_ME_ERROR:", err);
    return NextResponse.json(
      { error: "Failed to fetch profile data", details: String(err?.message ?? err) },
      { status: 500 }
    );
  }
}
