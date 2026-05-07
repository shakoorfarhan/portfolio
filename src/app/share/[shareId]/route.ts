import { NextResponse } from "next/server";
import { getRedis } from "@/lib/redis";
import { getSignedObjectUrl } from "@/lib/storage";

const SHARE_PREFIX = "portfolio-share";
const SHARE_REDIRECT_TTL_SECONDS = 60 * 60; // 1 hour signed URL

type RouteContext = {
  params: Promise<{
    shareId: string;
  }>;
};

export async function GET(_: Request, { params }: RouteContext) {
  const { shareId } = await params;

  if (!shareId) {
    return NextResponse.json({ error: "Missing share id." }, { status: 400 });
  }

  try {
    const redis = await getRedis();
    const exportKey = await redis.get(`${SHARE_PREFIX}:${shareId}`);

    if (!exportKey) {
      return NextResponse.json(
        { error: "This link has expired or is no longer available." },
        { status: 404 }
      );
    }

    try {
      const signedUrl = await getSignedObjectUrl(
        exportKey,
        SHARE_REDIRECT_TTL_SECONDS
      );
      return NextResponse.redirect(signedUrl, { status: 302 });
    } catch (err) {
      console.error("PORTFOLIO_SHARE_SIGN_URL_ERROR", err);
      return NextResponse.json(
        { error: "Unable to generate share link right now." },
        { status: 500 }
      );
    }
  } catch (err) {
    console.error("PORTFOLIO_SHARE_REDIS_ERROR", err);
    return NextResponse.json(
      { error: "Unable to validate this link right now." },
      { status: 500 }
    );
  }
}
