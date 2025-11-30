import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireActiveUser } from "@/lib/authz";

export async function GET(req: Request) {
  try {
    const snapshot = await requireActiveUser();
    if (!snapshot) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { user } = snapshot;
    
    // Get user's connections (accepted) - handle case where table doesn't exist yet
    let connections: any[] = [];
    try {
      connections = await db.connection.findMany({
      where: {
        OR: [
          { requesterId: user.id, status: "accepted" },
          { receiverId: user.id, status: "accepted" },
        ],
      },
      select: {
        requesterId: true,
        receiverId: true,
      },
      });
    } catch (err: any) {
      // Table might not exist yet - that's okay, just use empty connections
      console.warn("Connections table not available:", err.message);
      connections = [];
    }

    const connectedUserIds = new Set<string>();
    connections.forEach((conn) => {
      if (conn.requesterId === user.id) {
        connectedUserIds.add(conn.receiverId);
      } else {
        connectedUserIds.add(conn.requesterId);
      }
    });
    connectedUserIds.add(user.id); // Include own posts

    // Get user's skills for personalization
    const profile = await db.userProfile.findUnique({
      where: { userId: user.id },
      select: { skills: true },
    });

    const userSkills = profile?.skills || [];

    // Fetch posts from connections and system posts (trends)
    let posts: any[] = [];
    try {
      posts = await db.post.findMany({
      where: {
        OR: [
          { authorId: { in: Array.from(connectedUserIds) } },
          { type: { in: ["job_trend", "salary_trend", "market_trend"] } },
        ],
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
      take: 50,
      });
    } catch (err: any) {
      // Table might not exist yet
      console.warn("Posts table not available:", err.message);
      posts = [];
    }

    // Format posts with like status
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
    console.error("Newsfeed error:", error);
    return NextResponse.json(
      { error: "Failed to fetch newsfeed" },
      { status: 500 }
    );
  }
}

