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
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q") || "";
    const limit = parseInt(searchParams.get("limit") || "20");

    if (!query || query.length < 2) {
      return NextResponse.json({ users: [] });
    }

    const users = await db.user.findMany({
      where: {
        AND: [
          { id: { not: user.id } },
          {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { email: { contains: query, mode: "insensitive" } },
              {
                profile: {
                  OR: [
                    { headline: { contains: query, mode: "insensitive" } },
                    { location: { contains: query, mode: "insensitive" } },
                  ],
                },
              },
            ],
          },
        ],
      },
      include: {
        profile: {
          select: {
            avatarUrl: true,
            headline: true,
            location: true,
          },
        },
      },
      take: limit,
    });

    // Check existing connections
    const userIds = users.map((u) => u.id);
    const connections = await db.connection.findMany({
      where: {
        OR: [
          { requesterId: user.id, receiverId: { in: userIds } },
          { receiverId: user.id, requesterId: { in: userIds } },
        ],
      },
    });

    const connectionMap = new Map<string, string>();
    connections.forEach((conn) => {
      const otherId = conn.requesterId === user.id ? conn.receiverId : conn.requesterId;
      connectionMap.set(otherId, conn.status);
    });

    const formattedUsers = users.map((u) => ({
      id: u.id,
      name: u.name || u.email.split("@")[0],
      email: u.email,
      avatarUrl: u.profile?.avatarUrl || "/profile.png",
      headline: u.profile?.headline || null,
      location: u.profile?.location || null,
      connectionStatus: connectionMap.get(u.id) || null,
    }));

    return NextResponse.json({ users: formattedUsers });
  } catch (error) {
    console.error("Search users error:", error);
    return NextResponse.json(
      { error: "Failed to search users" },
      { status: 500 }
    );
  }
}

