import { NextResponse } from "next/server";
import { fetchExternalJobs } from "@/lib/externalJobs";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const field = searchParams.get("q")?.toLowerCase() || "react";
    const location = searchParams.get("location") || "remote";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const time = searchParams.get("time") || "all";

    const jobs = await fetchExternalJobs(field, page, location, time);

    // ✅ strict keyword filtering (title or description must include search term)
    const filteredJobs = jobs.filter((job: any) => {
      const text = `${job.title} ${job.description}`.toLowerCase();
      return text.includes(field);
    });

    return NextResponse.json({ jobs: filteredJobs, total: filteredJobs.length });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Failed to fetch external jobs", details: err.message },
      { status: 500 }
    );
  }
}