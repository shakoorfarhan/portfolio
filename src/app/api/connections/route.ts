import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireActiveUser } from "@/lib/authz";
import { z } from "zod";

const createConnectionSchema = z.object({
  receiverId: z.string(),
});

export async function GET(req: Request) {
  try {
    const snapshot = await requireActiveUser();
    if (!snapshot) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { user } = snapshot;
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") as "pending" | "accepted" | "rejected" | null;

    const where: any = {
      OR: [
        { requesterId: user.id },
        { receiverId: user.id },
      ],
    };

    if (status) {
      where.status = status;
    }

    let connections: any[] = [];
    try {
      connections = await db.connection.findMany({
      where,
      include: {
        requester: {
          select: {
            id: true,
            name: true,
            email: true,
            profile: {
              select: {
                avatarUrl: true,
                headline: true,
                location: true,
              },
            },
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            email: true,
            profile: {
              select: {
                avatarUrl: true,
                headline: true,
                location: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      });
    } catch (err: any) {
      // Table might not exist yet
      console.warn("Connections table not available:", err.message);
      connections = [];
    }

    const formattedConnections = connections.map((conn) => {
      const otherUser = conn.requesterId === user.id ? conn.receiver : conn.requester;
      return {
        id: conn.id,
        status: conn.status,
        user: {
          id: otherUser.id,
          name: otherUser.name || otherUser.email.split("@")[0],
          email: otherUser.email,
          avatarUrl: otherUser.profile?.avatarUrl || "/profile.png",
          headline: otherUser.profile?.headline || null,
          location: otherUser.profile?.location || null,
        },
        isRequester: conn.requesterId === user.id,
        createdAt: conn.createdAt,
      };
    });

    return NextResponse.json({ connections: formattedConnections });
  } catch (error) {
    console.error("Get connections error:", error);
    return NextResponse.json(
      { error: "Failed to fetch connections" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const snapshot = await requireActiveUser();
    if (!snapshot) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { user } = snapshot;
    const body = await req.json();
    const data = createConnectionSchema.parse(body);

    if (data.receiverId === user.id) {
      return NextResponse.json(
        { error: "Cannot connect with yourself" },
        { status: 400 }
      );
    }

    // Check if connection already exists
    let existing: any = null;
    try {
      existing = await db.connection.findFirst({
      where: {
        OR: [
          { requesterId: user.id, receiverId: data.receiverId },
          { requesterId: data.receiverId, receiverId: user.id },
        ],
      },
      });
    } catch (err: any) {
      // Table might not exist yet
      console.warn("Connections table not available:", err.message);
      existing = null;
    }

    if (existing) {
      return NextResponse.json(
        { error: "Connection already exists" },
        { status: 400 }
      );
    }

    let connection: any;
    try {
      connection = await db.connection.create({
      data: {
        requesterId: user.id,
        receiverId: data.receiverId,
        status: "pending",
      },
      include: {
        receiver: {
          select: {
            id: true,
            name: true,
            email: true,
            profile: {
              select: {
                avatarUrl: true,
                headline: true,
                location: true,
              },
            },
          },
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

    const formattedConnection = {
      id: connection.id,
      status: connection.status,
      user: {
        id: connection.receiver.id,
        name: connection.receiver.name || connection.receiver.email.split("@")[0],
        email: connection.receiver.email,
        avatarUrl: connection.receiver.profile?.avatarUrl || "/profile.png",
        headline: connection.receiver.profile?.headline || null,
        location: connection.receiver.profile?.location || null,
      },
      isRequester: true,
      createdAt: connection.createdAt,
    };

    return NextResponse.json({ connection: formattedConnection }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.errors },
        { status: 400 }
      );
    }
    console.error("Create connection error:", error);
    return NextResponse.json(
      { error: "Failed to create connection" },
      { status: 500 }
    );
  }
}

