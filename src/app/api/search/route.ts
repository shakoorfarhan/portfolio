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

    // Prefer filtered results but fallback to raw results if filtering yields none
    const filteredJobs = jobs.filter((job: any) => {
      const text = `${job.title || ''} ${job.description || ''}`.toLowerCase();
      return field ? text.includes(field) : true;
    });

    const finalJobs = filteredJobs.length > 0 ? filteredJobs : jobs;
    return NextResponse.json({ jobs: finalJobs, total: finalJobs.length });
  } catch (err: any) {
    // Graceful fallback: return empty job list rather than an error
    console.warn("/api/search fallback due to error:", err?.message || err);
    return NextResponse.json({ jobs: [], total: 0 });
  }
}