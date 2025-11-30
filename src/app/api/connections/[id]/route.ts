import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireActiveUser } from "@/lib/authz";
import { z } from "zod";

const updateConnectionSchema = z.object({
  status: z.enum(["accepted", "rejected"]),
});

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const snapshot = await requireActiveUser();
    if (!snapshot) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { user } = snapshot;
    const connectionId = params.id;
    const body = await req.json();
    const data = updateConnectionSchema.parse(body);

    // Verify user is the receiver
    const connection = await db.connection.findUnique({
      where: { id: connectionId },
    });

    if (!connection) {
      return NextResponse.json(
        { error: "Connection not found" },
        { status: 404 }
      );
    }

    if (connection.receiverId !== user.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    const updated = await db.connection.update({
      where: { id: connectionId },
      data: { status: data.status },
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
      },
    });

    const formattedConnection = {
      id: updated.id,
      status: updated.status,
      user: {
        id: updated.requester.id,
        name: updated.requester.name || updated.requester.email.split("@")[0],
        email: updated.requester.email,
        avatarUrl: updated.requester.profile?.avatarUrl || "/profile.png",
        headline: updated.requester.profile?.headline || null,
        location: updated.requester.profile?.location || null,
      },
      isRequester: false,
      createdAt: updated.createdAt,
    };

    return NextResponse.json({ connection: formattedConnection });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.errors },
        { status: 400 }
      );
    }
    console.error("Update connection error:", error);
    return NextResponse.json(
      { error: "Failed to update connection" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const snapshot = await requireActiveUser();
    if (!snapshot) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { user } = snapshot;
    const connectionId = params.id;

    const connection = await db.connection.findUnique({
      where: { id: connectionId },
    });

    if (!connection) {
      return NextResponse.json(
        { error: "Connection not found" },
        { status: 404 }
      );
    }

    // Only requester or receiver can delete
    if (connection.requesterId !== user.id && connection.receiverId !== user.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    await db.connection.delete({
      where: { id: connectionId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete connection error:", error);
    return NextResponse.json(
      { error: "Failed to delete connection" },
      { status: 500 }
    );
  }
}

