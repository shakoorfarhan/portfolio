import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { withCORS } from "@/lib/cors";
import { invalidateUserSnapshots } from "@/lib/cache";

export async function OPTIONS() {
  return withCORS(new Response(null, { status: 204 }));
}

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return withCORS(NextResponse.json({ error: "Unauthorized" }, { status: 401 }));

  const apiToken = await db.apiToken.findUnique({ where: { token } });
  if (!apiToken) return withCORS(NextResponse.json({ error: "Unauthorized" }, { status: 401 }));

  const { jobTitle, company, jobUrl, status } = await req.json();

  const trackedJob = await db.trackedJob.create({
    data: { userId: apiToken.userId, jobTitle, company, jobUrl, status },
  });

  await invalidateUserSnapshots(apiToken.userId);

  return withCORS(NextResponse.json({ success: true, trackedJob }));
}
