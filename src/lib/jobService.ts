import { ExternalJob, ExternalJobFetchError, fetchExternalJobs } from "./externalJobs";
import { fetchJobsFromCache, normalizeRegion, normalizeSkill, persistJobResults } from "./jobCache";

type FetchJobParams = {
  field: string;
  page?: number;
  location?: string;
  timeFilter?: string;
  jobType?: string;
  expLevel?: string;
  workType?: string;
  geoid?: string;
  fallbackSkills?: string[];
  pageSize?: number;
  persist?: boolean;
};

export type JobFetchResult = {
  jobs: ExternalJob[];
  total: number;
  source: "api" | "cache";
  meta: {
    limitHit: boolean;
    matchedSkill: string | null;
    matchedRegion: string | null;
    errorMessage?: string;
  };
};

export async function fetchJobsWithFallback(params: FetchJobParams): Promise<JobFetchResult> {
  const field = params.field || "react";
  const location = params.location || "remote";
  const page = Math.max(params.page ?? 1, 1);
  const timeFilter = params.timeFilter || "all";
  const pageSize = Math.max(params.pageSize ?? 20, 1);

  try {
    const jobs = await fetchExternalJobs(
      field,
      page,
      location,
      timeFilter,
      params.jobType,
      params.expLevel,
      params.workType,
      params.geoid
    );

    const total = jobs.length;

    if (params.persist !== false && page === 1 && total > 0) {
      await persistJobResults(jobs, {
        skill: field,
        region: location,
        total,
        page,
      });
    }

    return {
      jobs,
      total,
      source: "api",
      meta: {
        limitHit: false,
        matchedSkill: normalizeSkill(field),
        matchedRegion: normalizeRegion(location),
      },
    };
  } catch (err) {
    if (err instanceof ExternalJobFetchError) {
      const cached = await fetchJobsFromCache({
        skill: field,
        region: location,
        page,
        pageSize,
        fallbackSkills: params.fallbackSkills,
      });

      if (cached) {
        return {
          jobs: cached.jobs,
          total: cached.total,
          source: "cache",
          meta: {
            limitHit: err.code === "RATE_LIMIT" || err.code === "NO_API_KEY",
            matchedSkill: cached.meta.matchedSkill,
            matchedRegion: cached.meta.matchedRegion,
            errorMessage: err.message,
          },
        };
      }

      return {
        jobs: [],
        total: 0,
        source: "cache",
        meta: {
          limitHit: err.code === "RATE_LIMIT" || err.code === "NO_API_KEY",
          matchedSkill: null,
          matchedRegion: null,
          errorMessage: err.message,
        },
      };
    }

    throw err;
  }
}
