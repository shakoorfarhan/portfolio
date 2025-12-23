import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireActiveUser } from "@/lib/authz";
import {
  dbNotReadyResponse,
  ensureModelReady,
  isDbNotReadyError,
  modelNotReadyResponse,
} from "@/lib/dbNotReady";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const revalidate = 0;

export async function OPTIONS() {
  return NextResponse.json({ ok: true });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const snapshot = await requireActiveUser();
    if (!snapshot) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (
      !ensureModelReady((db as any).post) ||
      !ensureModelReady((db as any).postLike)
    ) {
      return modelNotReadyResponse();
    }
    const { user } = snapshot;
    const postId = params.id;

    // Check if already liked
    let existingLike: any = null;
    try {
      existingLike = await db.postLike.findUnique({
      where: {
        postId_userId: {
          postId,
          userId: user.id,
        },
      },
      });
    } catch (err: any) {
      if (isDbNotReadyError(err)) {
        return dbNotReadyResponse();
      }
      throw err;
    }

    if (existingLike) {
      // Unlike
      try {
        await db.postLike.delete({
          where: { id: existingLike.id },
        });
        await db.post.update({
          where: { id: postId },
          data: { likesCount: { decrement: 1 } },
        });
        return NextResponse.json({ liked: false });
      } catch (err: any) {
        if (isDbNotReadyError(err)) {
          return dbNotReadyResponse();
        }
        throw err;
      }
    } else {
      // Like
      try {
        await db.postLike.create({
          data: {
            postId,
            userId: user.id,
          },
        });
        await db.post.update({
          where: { id: postId },
          data: { likesCount: { increment: 1 } },
        });
        return NextResponse.json({ liked: true });
      } catch (err: any) {
        if (isDbNotReadyError(err)) {
          return dbNotReadyResponse();
        }
        throw err;
      }
    }
  } catch (error) {
    if (isDbNotReadyError(error)) {
      return dbNotReadyResponse();
    }
    console.error("Like post error:", error);
    return NextResponse.json(
      { error: "Failed to like/unlike post" },
      { status: 500 }
    );
  }
}
