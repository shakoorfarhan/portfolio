import { NextResponse } from "next/server";
import { CacheKeys, CacheTTL, getCachedJSON, setCachedJSON } from "@/lib/cache";
import { fetchJobsWithFallback } from "@/lib/jobService";
import { normalizeSkill } from "@/lib/jobCache";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";

function canonicalizeParams(searchParams: URLSearchParams) {
  const entries = Array.from(searchParams.entries()).sort(([a], [b]) =>
    a.localeCompare(b)
  );
  return JSON.stringify(entries);
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const fieldInput = searchParams.get("q")?.trim() || "react";
    const field = fieldInput || "react";
    const normalizedField = normalizeSkill(field);
    const location = searchParams.get("location") || "remote";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const time = searchParams.get("time") || "all";
    const jobType = searchParams.get("type") || undefined;
    const expLevel = searchParams.get("level") || undefined;
    const workType = searchParams.get("workType") || undefined;
    const geoid = searchParams.get("geoid") || undefined;

    const canonical = canonicalizeParams(searchParams);
    const cacheKey = CacheKeys.jobSearch(canonical);

    const cached = await getCachedJSON<any>(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    let fallbackSkills: string[] = [];
    try {
      const session = await getSession();
      if (session?.userId) {
        const profile = await db.userProfile.findUnique({
          where: { userId: session.userId },
          select: { skills: true },
        });
        fallbackSkills =
          profile?.skills
            ?.map((skill) => (typeof skill === "string" ? skill.trim() : ""))
            .filter(Boolean) ?? [];
      }
    } catch (profileErr) {
      console.warn("Failed to resolve user skills for fallback search:", profileErr);
    }

    const result = await fetchJobsWithFallback({
      field,
      page,
      location,
      timeFilter: time,
      jobType,
      expLevel,
      workType,
      geoid: geoid ?? undefined,
      fallbackSkills,
    });

    const shouldFilter =
      result.source === "api" || normalizeSkill(result.meta.matchedSkill || "") === normalizedField;

    const filteredJobs = shouldFilter
      ? result.jobs.filter((job) => {
          const text = `${job.title || ""} ${job.description || ""}`.toLowerCase();
          return normalizedField ? text.includes(normalizedField) : true;
        })
      : result.jobs;

    const finalJobs =
      filteredJobs.length > 0 || !shouldFilter ? filteredJobs : result.jobs;

    const payload = {
      jobs: finalJobs,
      total: result.source === "cache" ? result.total : finalJobs.length,
      source: result.source,
      meta: result.meta,
    };

    const ttl = result.meta.limitHit ? Math.min(CacheTTL.jobSearch, 60) : CacheTTL.jobSearch;
    await setCachedJSON(cacheKey, payload, ttl);

    return NextResponse.json(payload);
  } catch (err: any) {
    // Graceful fallback: return empty job list rather than an error
    console.warn("/api/search fallback due to error:", err?.message || err);
    return NextResponse.json({ jobs: [], total: 0 });
  }
}
