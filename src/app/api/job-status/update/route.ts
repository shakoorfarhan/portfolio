import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { withCORS } from "@/lib/cors";
import { invalidateUserSnapshots } from "@/lib/cache";

export async function POST(req: Request) {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { jobId, status } = await req.json();
    if (!jobId || !status) {
      return NextResponse.json({ error: "Missing jobId or status" }, { status: 400 });
    }

    const updatedJob = await db.trackedJob.update({
      where: { id: jobId },
      data: { status },
    });

    await invalidateUserSnapshots(sess.userId);

    return withCORS(NextResponse.json({ success: true, updatedJob }));
  } catch (err: any) {
    console.error("JOB_STATUS_UPDATE_ERROR:", err);
    return withCORS(
      NextResponse.json(
        { error: "Failed to update job status", details: err.message },
        { status: 500 }
      )
    );
  }
}
