import { NextResponse } from "next/server";
import { fetchExternalJobs } from "@/lib/externalJobs";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const field = searchParams.get("q") || "react";
    console.log("Field:", field); // Debug log
    const location = searchParams.get("location") || "remote";
    const page = parseInt(searchParams.get("page") || "1", 10);

    const jobs = await fetchExternalJobs(field, page, location);

    return NextResponse.json({ jobs, total: jobs.length });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Failed to fetch external jobs", details: err.message },
      { status: 500 }
    );
  }
}