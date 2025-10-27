import { NextResponse } from "next/server";
import { fetchExternalJobs } from "@/lib/externalJobs";
import { CacheKeys, CacheTTL, withCache } from "@/lib/cache";

function canonicalizeParams(searchParams: URLSearchParams) {
  const entries = Array.from(searchParams.entries()).sort(([a], [b]) =>
    a.localeCompare(b)
  );
  return JSON.stringify(entries);
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const field = searchParams.get("q")?.toLowerCase() || "react";
    const location = searchParams.get("location") || "remote";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const time = searchParams.get("time") || "all";
    const jobType = searchParams.get("type") || undefined;
    const expLevel = searchParams.get("level") || undefined;
    const workType = searchParams.get("workType") || undefined;
    const geoid = searchParams.get("geoid") || undefined;

    const canonical = canonicalizeParams(searchParams);
    const cacheKey = CacheKeys.jobSearch(canonical);

    const payload = await withCache(
      cacheKey,
      CacheTTL.jobSearch,
      async () => {
        const jobs = await fetchExternalJobs(
          field,
          page,
          location,
          time,
          jobType,
          expLevel,
          workType,
          geoid
        );

        // Prefer filtered results but fallback to raw results if filtering yields none
        const filteredJobs = jobs.filter((job: any) => {
          const text = `${job.title || ""} ${job.description || ""}`.toLowerCase();
          return field ? text.includes(field) : true;
        });

        const finalJobs = filteredJobs.length > 0 ? filteredJobs : jobs;
        return { jobs: finalJobs, total: finalJobs.length };
      }
    );

    return NextResponse.json(payload);
  } catch (err: any) {
    // Graceful fallback: return empty job list rather than an error
    console.warn("/api/search fallback due to error:", err?.message || err);
    return NextResponse.json({ jobs: [], total: 0 });
  }
}
