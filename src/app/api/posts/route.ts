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

export async function OPTIONS() {
  return NextResponse.json({ ok: true });
}

const createPostSchema = z.object({
  content: z.string().min(1).max(5000),
  type: z.enum(["job_trend", "salary_trend", "market_trend", "general"]).optional(),
  imageUrl: z.string().url().optional(),
  linkUrl: z.string().url().optional(),
  linkTitle: z.string().optional(),
  linkDescription: z.string().optional(),
  linkImage: z.string().url().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const snapshot = await requireActiveUser();
    if (!snapshot) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!ensureModelReady((db as any).post)) {
      return modelNotReadyResponse();
    }
    const { user } = snapshot;
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    const limit = parseInt(searchParams.get("limit") || "20");

    const where: any = {};
    if (type) {
      where.type = type;
    }

    let posts: any[] = [];
    try {
      posts = await db.post.findMany({
      where,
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
        likes: {
          where: { userId: user.id },
          select: { id: true },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      });
    } catch (err: any) {
      console.warn("Posts table not available:", err.message);
      posts = [];
    }

    const formattedPosts = posts.map((post) => ({
      id: post.id,
      content: post.content,
      type: post.type,
      imageUrl: post.imageUrl,
      linkUrl: post.linkUrl,
      linkTitle: post.linkTitle,
      linkDescription: post.linkDescription,
      linkImage: post.linkImage,
      author: {
        id: post.author.id,
        name: post.author.name || post.author.email.split("@")[0],
        email: post.author.email,
        avatarUrl: post.author.profile?.avatarUrl || "/profile.png",
        headline: post.author.profile?.headline || null,
      },
      likesCount: post._count.likes,
      commentsCount: post._count.comments,
      isLiked: post.likes.length > 0,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    }));

    return NextResponse.json({ posts: formattedPosts });
  } catch (error) {
    if (isDbNotReadyError(error)) {
      return dbNotReadyResponse();
    }
    console.error("Get posts error:", error);
    return NextResponse.json(
      { error: "Failed to fetch posts" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const snapshot = await requireActiveUser();
    if (!snapshot) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { user } = snapshot;
    const body = await req.json();
    const data = createPostSchema.parse(body);

    if (!ensureModelReady((db as any).post)) {
      return modelNotReadyResponse();
    }

    let post: any;
    try {
      post = await db.post.create({
      data: {
        authorId: user.id,
        content: data.content,
        type: data.type || "general",
        imageUrl: data.imageUrl,
        linkUrl: data.linkUrl,
        linkTitle: data.linkTitle,
        linkDescription: data.linkDescription,
        linkImage: data.linkImage,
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
      id: post.id,
      content: post.content,
      type: post.type,
      imageUrl: post.imageUrl,
      linkUrl: post.linkUrl,
      linkTitle: post.linkTitle,
      linkDescription: post.linkDescription,
      linkImage: post.linkImage,
      author: {
        id: post.author.id,
        name: post.author.name || post.author.email.split("@")[0],
        email: post.author.email,
        avatarUrl: post.author.profile?.avatarUrl || "/profile.png",
        headline: post.author.profile?.headline || null,
      },
      likesCount: post._count.likes,
      commentsCount: post._count.comments,
      isLiked: false,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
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
    console.error("Create post error:", error);
    return NextResponse.json(
      { error: "Failed to create post" },
      { status: 500 }
    );
  }
}
