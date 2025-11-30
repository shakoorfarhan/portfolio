import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireActiveUser } from "@/lib/authz";

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const snapshot = await requireActiveUser();
    if (!snapshot) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
      if (err.message?.includes("does not exist") || err.message?.includes("relation")) {
        return NextResponse.json(
          { error: "Database tables not set up. Please run migrations." },
          { status: 503 }
        );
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
        if (err.message?.includes("does not exist") || err.message?.includes("relation")) {
          return NextResponse.json(
            { error: "Database tables not set up. Please run migrations." },
            { status: 503 }
          );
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
        if (err.message?.includes("does not exist") || err.message?.includes("relation")) {
          return NextResponse.json(
            { error: "Database tables not set up. Please run migrations." },
            { status: 503 }
          );
        }
        throw err;
      }
    }
  } catch (error) {
    console.error("Like post error:", error);
    return NextResponse.json(
      { error: "Failed to like/unlike post" },
      { status: 500 }
    );
  }
}

