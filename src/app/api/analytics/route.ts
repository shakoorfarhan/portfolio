import { NextResponse } from "next/server";
import { CacheKeys, CacheTTL, getCachedJSON, setCachedJSON, withCache } from "@/lib/cache";
import { fetchJobsWithFallback } from "@/lib/jobService";
import { normalizeSkill } from "@/lib/jobCache";

type RegionInput = {
  label: string;
  query: string;
};

const toCanonicalParams = (params: URLSearchParams) => {
  const entries = Array.from(params.entries()).sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(entries);
};

const sanitizeSkills = (skills: unknown): string[] => {
  if (!Array.isArray(skills)) return [];
  const skillMap = new Map<string, string>();
  for (const raw of skills) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!skillMap.has(key)) {
      skillMap.set(key, trimmed);
    }
  }
  return Array.from(skillMap.values());
};

const sanitizeRegions = (regions: unknown): RegionInput[] => {
  if (!Array.isArray(regions)) return [];
  const regionMap = new Map<string, RegionInput>();

  for (const entry of regions) {
    if (!entry || typeof entry !== "object") continue;
    const labelRaw = "label" in entry && typeof entry.label === "string" ? entry.label : "";
    const queryRaw = "query" in entry && typeof entry.query === "string" ? entry.query : "";
    const query = queryRaw.trim();
    if (!query) continue;
    const label = labelRaw?.trim() || query;
    const key = query.toLowerCase();
    if (!regionMap.has(key)) {
      regionMap.set(key, { label, query });
    }
  }

  return Array.from(regionMap.values());
};

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const skills = sanitizeSkills(body.skills);
    const regions = sanitizeRegions(body.regions);

    if (skills.length === 0 || regions.length === 0) {
      return NextResponse.json({ insights: [] });
    }

    const cacheKey = CacheKeys.analyticsInsights(skills, regions);
    const payload = await withCache(cacheKey, CacheTTL.analyticsInsights, async () => {
      const insights: Array<{
        skill: string;
        regions: Array<{ label: string; total: number }>;
      }> = [];

      for (const skill of skills) {
        const normalizedSkillValue = normalizeSkill(skill);
        const regionTotals: Array<{ label: string; total: number }> = [];

        for (const { label, query } of regions) {
          try {
            const params = new URLSearchParams();
            params.set("q", skill);
            params.set("location", query);
            params.set("page", "1");
            params.set("time", "all");

            const canonical = toCanonicalParams(params);
            const jobCacheKey = CacheKeys.jobSearch(canonical);

            let searchPayload = await getCachedJSON<any>(jobCacheKey);

            if (!searchPayload) {
              const result = await fetchJobsWithFallback({
                field: skill,
                page: 1,
                location: query,
                timeFilter: "all",
                fallbackSkills: [skill],
              });

              const matchedSkill = normalizeSkill(result.meta.matchedSkill || "");
              const shouldFilter = result.source === "api" || matchedSkill === normalizedSkillValue;

              const filteredJobs = shouldFilter
                ? result.jobs.filter((job) => {
                    const text = `${job.title || ""} ${job.description || ""}`.toLowerCase();
                    return normalizedSkillValue ? text.includes(normalizedSkillValue) : true;
                  })
                : result.jobs;

              const finalJobs =
                filteredJobs.length > 0 || !shouldFilter ? filteredJobs : result.jobs;

              searchPayload = {
                jobs: finalJobs,
                total: result.source === "cache" ? result.total : finalJobs.length,
                source: result.source,
                meta: result.meta,
              };

              const ttl = result.meta.limitHit
                ? Math.min(CacheTTL.jobSearch, 60)
                : CacheTTL.jobSearch;
              await setCachedJSON(jobCacheKey, searchPayload, ttl);
            }

            const total =
              typeof searchPayload.total === "number"
                ? searchPayload.total
                : Array.isArray(searchPayload.jobs)
                ? searchPayload.jobs.length
                : 0;

            regionTotals.push({ label, total });
          } catch (regionErr) {
            console.warn("ANALYTICS_REGION_ERROR", {
              skill: normalizedSkillValue,
              region: query,
              error: regionErr instanceof Error ? regionErr.message : regionErr,
            });
            regionTotals.push({ label, total: 0 });
          }
        }

        insights.push({
          skill,
          regions: regionTotals,
        });
      }

      return {
        insights,
        generatedAt: new Date().toISOString(),
      };
    });

    return NextResponse.json(payload);
  } catch (err: any) {
    console.error("ANALYTICS_ROUTE_ERROR:", err);
    return NextResponse.json(
      { error: "Unable to compute analytics insights" },
      { status: 500 }
    );
  }
}
