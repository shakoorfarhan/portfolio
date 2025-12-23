import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireActiveUser } from "@/lib/authz";
import {
  dbNotReadyResponse,
  ensureModelReady,
  isDbNotReadyError,
  modelNotReadyResponse,
} from "@/lib/dbNotReady";
import { z } from "zod";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const revalidate = 0;

const createCommentSchema = z.object({
  content: z.string().min(1).max(1000),
});

export async function OPTIONS() {
  return NextResponse.json({ ok: true });
}

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const postId = params.id;

    if (!ensureModelReady((db as any).postComment)) {
      return modelNotReadyResponse();
    }

    let comments: any[] = [];
    try {
      comments = await db.postComment.findMany({
      where: { postId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            profile: {
              select: {
                avatarUrl: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
      });
    } catch (err: any) {
      if (isDbNotReadyError(err)) {
        return dbNotReadyResponse();
      }
      console.warn("Comments table not available:", err.message);
      comments = [];
    }

    const formattedComments = comments.map((comment) => ({
      id: comment.id,
      content: comment.content,
      author: {
        id: comment.user.id,
        name: comment.user.name || comment.user.email.split("@")[0],
        avatarUrl: comment.user.profile?.avatarUrl || "/profile.png",
      },
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
    }));

    return NextResponse.json({ comments: formattedComments });
  } catch (error) {
    console.error("Get comments error:", error);
    return NextResponse.json(
      { error: "Failed to fetch comments" },
      { status: 500 }
    );
  }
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

    if (!ensureModelReady((db as any).postComment) || !ensureModelReady((db as any).post)) {
      return modelNotReadyResponse();
    }

    const { user } = snapshot;
    const postId = params.id;
    const body = await req.json();
    const data = createCommentSchema.parse(body);

    let comment: any;
    try {
      comment = await db.postComment.create({
      data: {
        postId,
        userId: user.id,
        content: data.content,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            profile: {
              select: {
                avatarUrl: true,
              },
            },
          },
        },
      },
      });
    } catch (err: any) {
      if (isDbNotReadyError(err)) {
        return dbNotReadyResponse();
      }
      throw err;
    }

    // Update comments count
    try {
      await db.post.update({
      where: { id: postId },
      data: { commentsCount: { increment: 1 } },
      });
    } catch (err: any) {
      if (isDbNotReadyError(err)) {
        return dbNotReadyResponse();
      }
      // If update fails, still return the comment
      console.warn("Failed to update comments count:", err.message);
    }

    const formattedComment = {
      id: comment.id,
      content: comment.content,
      author: {
        id: comment.user.id,
        name: comment.user.name || comment.user.email.split("@")[0],
        avatarUrl: comment.user.profile?.avatarUrl || "/profile.png",
      },
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
    };

    return NextResponse.json({ comment: formattedComment }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.issues },
        { status: 400 }
      );
    }
    if (isDbNotReadyError(error)) {
      return dbNotReadyResponse();
    }
    console.error("Create comment error:", error);
    return NextResponse.json(
      { error: "Failed to create comment" },
      { status: 500 }
    );
  }
}
