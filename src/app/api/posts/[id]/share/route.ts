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

const sharePostSchema = z.object({
  content: z.string().optional(),
  shareToConnections: z.boolean().optional(),
});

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
    const { user } = snapshot;
    const postId = params.id;
    const body = await req.json();
    const data = sharePostSchema.parse(body);

    // Get the original post
    let originalPost: any;
    try {
      if (!ensureModelReady((db as any).post)) {
        return modelNotReadyResponse();
      }
      originalPost = await db.post.findUnique({
        where: { id: postId },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
              profile: {
                select: {
                  avatarUrl: true,
                  headline: true,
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
      return NextResponse.json(
        { error: "Post not found" },
        { status: 404 }
      );
    }

    if (!originalPost) {
      return NextResponse.json(
        { error: "Post not found" },
        { status: 404 }
      );
    }

    // Create a shared post (repost)
    let sharedPost: any;
    try {
      const shareContent = data.content || `Shared: ${originalPost.content}`;
      sharedPost = await db.post.create({
        data: {
          authorId: user.id,
          content: shareContent,
          type: originalPost.type,
          imageUrl: originalPost.imageUrl,
          linkUrl: originalPost.linkUrl,
          linkTitle: originalPost.linkTitle,
          linkDescription: originalPost.linkDescription,
          linkImage: originalPost.linkImage,
        },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
              profile: {
                select: {
                  avatarUrl: true,
                  headline: true,
                },
              },
            },
          },
          _count: {
            select: {
              likes: true,
              comments: true,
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

    const formattedPost = {
      id: sharedPost.id,
      content: sharedPost.content,
      type: sharedPost.type,
      imageUrl: sharedPost.imageUrl,
      linkUrl: sharedPost.linkUrl,
      linkTitle: sharedPost.linkTitle,
      linkDescription: sharedPost.linkDescription,
      linkImage: sharedPost.linkImage,
      author: {
        id: sharedPost.author.id,
        name: sharedPost.author.name || sharedPost.author.email.split("@")[0],
        email: sharedPost.author.email,
        avatarUrl: sharedPost.author.profile?.avatarUrl || "/profile.png",
        headline: sharedPost.author.profile?.headline || null,
      },
      likesCount: sharedPost._count.likes,
      commentsCount: sharedPost._count.comments,
      isLiked: false,
      createdAt: sharedPost.createdAt,
      updatedAt: sharedPost.updatedAt,
    };

    return NextResponse.json({ post: formattedPost }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.errors },
        { status: 400 }
      );
    }
    if (isDbNotReadyError(error)) {
      return dbNotReadyResponse();
    }
    console.error("Share post error:", error);
    return NextResponse.json(
      { error: "Failed to share post" },
      { status: 500 }
    );
  }
}

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const postId = params.id;
    
    // Generate share URL
    const origin = req.headers.get("origin") || 
                   process.env.NEXT_PUBLIC_APP_URL || 
                   "http://localhost:3000";
    
    const shareUrl = `${origin}/dashboard#post-${postId}`;
    
    return NextResponse.json({ 
      shareUrl,
      postId 
    });
  } catch (error) {
    console.error("Get share URL error:", error);
    return NextResponse.json(
      { error: "Failed to generate share URL" },
      { status: 500 }
    );
  }
}
