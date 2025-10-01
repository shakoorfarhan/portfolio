import { NextResponse } from "next/server";
import { fetchExternalJobs } from "@/lib/externalJobs";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const field = searchParams.get("q") || "react";
    const location = searchParams.get("location") || "remote";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const time = searchParams.get("time") || "all";

    const jobs = await fetchExternalJobs(field, page, location, time);

    return NextResponse.json({ jobs, total: jobs.length });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Failed to fetch external jobs", details: err.message },
      { status: 500 }
    );
  }
}