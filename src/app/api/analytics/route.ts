import { NextResponse } from "next/server";
import { fetchExternalJobs } from "@/lib/externalJobs";
import { CacheKeys, CacheTTL, withCache } from "@/lib/cache";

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
      const insights = [];

      for (const skill of skills) {
        const skillLower = skill.toLowerCase();

        const regionTotals = await Promise.all(
          regions.map(async ({ label, query }) => {
            try {
              const params = new URLSearchParams();
              params.set("q", skillLower);
              params.set("location", query);
              params.set("page", "1");
              params.set("time", "all");

              const canonical = toCanonicalParams(params);
              const searchPayload = await withCache(
                CacheKeys.jobSearch(canonical),
                CacheTTL.jobSearch,
                async () => {
                  try {
                    const jobs = await fetchExternalJobs(
                      skillLower,
                      1,
                      query,
                      "all"
                    );

                    const filteredJobs = jobs.filter((job: any) => {
                      const text = `${job.title || ""} ${job.description || ""}`.toLowerCase();
                      return skillLower ? text.includes(skillLower) : true;
                    });

                    const finalJobs = filteredJobs.length > 0 ? filteredJobs : jobs;
                    return { jobs: finalJobs, total: finalJobs.length };
                  } catch (innerErr) {
                    console.warn("ANALYTICS_FETCH_REGION_FALLBACK", {
                      skill: skillLower,
                      region: query,
                      error: innerErr instanceof Error ? innerErr.message : innerErr,
                    });
                    return { jobs: [], total: 0 };
                  }
                }
              );

              const total =
                typeof (searchPayload as any).total === "number"
                  ? (searchPayload as any).total
                  : Array.isArray((searchPayload as any).jobs)
                  ? (searchPayload as any).jobs.length
                  : 0;

              return {
                label,
                total,
              };
            } catch (regionErr) {
              console.warn("ANALYTICS_REGION_ERROR", {
                skill: skillLower,
                region: query,
                error: regionErr instanceof Error ? regionErr.message : regionErr,
              });
              return {
                label,
                total: 0,
              };
            }
          })
        );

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
