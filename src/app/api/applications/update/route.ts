import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { ApplicationStatus } from "@prisma/client";
import { invalidateUserSnapshots } from "@/lib/cache";

export async function PUT(request: Request) {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { applicationId, status, notes, responseDate } = body;

    if (!applicationId || !status) {
      return NextResponse.json({ error: "Application ID and status are required" }, { status: 400 });
    }

    // Verify the application belongs to the user
    const existingApplication = await db.application.findFirst({
      where: {
        id: applicationId,
        userId: sess.userId
      }
    });

    if (!existingApplication) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    // Update application
    const updatedApplication = await db.application.update({
      where: { id: applicationId },
      data: {
        status: status as ApplicationStatus,
        notes: notes || existingApplication.notes,
        responseDate: responseDate ? new Date(responseDate) : existingApplication.responseDate,
        updatedAt: new Date()
      },
      include: {
        jobPosting: {
          include: { employer: true }
        }
      }
    });

    await invalidateUserSnapshots(sess.userId);

    return NextResponse.json({
      success: true,
      application: updatedApplication
    });

  } catch (err: any) {
    console.error("APPLICATION_UPDATE_ERROR:", err);
    return NextResponse.json(
      { error: "Failed to update application", details: String(err?.message ?? err) },
      { status: 500 }
    );
  }
}
