import { GEO_ID_MAP } from "./geoIds";

export type ExternalJob = {
  id: string;
  title: string;
  company?: string;
  description?: string;
  requirements: string[];
  location?: string;
  type?: string;
  salary?: string | null;
  url?: string;
  createdAt?: string;
  source?: string;
  logo?: string | null;
  hasApplied?: boolean;
  metadata?: Record<string, unknown>;
};

type ExternalJobErrorCode = "NO_API_KEY" | "HTTP_ERROR" | "RATE_LIMIT";

const RATE_LIMIT_STATUSES = new Set([401, 402, 403, 407, 408, 409, 429, 430, 503]);

export class ExternalJobFetchError extends Error {
  code: ExternalJobErrorCode;
  status?: number;

  constructor(code: ExternalJobErrorCode, message: string, status?: number) {
    super(message);
    this.name = "ExternalJobFetchError";
    this.code = code;
    this.status = status;
  }
}

export async function fetchExternalJobs(
  field: string,
  page: number = 1,
  location: string = "remote",
  timeFilter: string = "all",
  jobType?: string,
  expLevel?: string,
  workType?: string,
  geoid?: string // optional override
): Promise<ExternalJob[]> {
  const apiKey = process.env.SCRAPINGDOG_API_KEY;

  if (!apiKey) {
    throw new ExternalJobFetchError(
      "NO_API_KEY",
      "SCRAPINGDOG_API_KEY is not configured."
    );
  }

  const normalizedLocation = location.trim().toLowerCase();
  const resolvedGeoid = geoid || GEO_ID_MAP[normalizedLocation] || "92000000";

  const baseUrl = new URL("https://api.scrapingdog.com/linkedinjobs");
  baseUrl.searchParams.set("api_key", apiKey);
  baseUrl.searchParams.set("field", field);
  baseUrl.searchParams.set("location", location);
  baseUrl.searchParams.set("page", page.toString());
  baseUrl.searchParams.set("geoid", resolvedGeoid);

  switch (timeFilter) {
    case "last_24h":
      baseUrl.searchParams.set("sort_by", "day");
      break;
    case "last_week":
      baseUrl.searchParams.set("sort_by", "week");
      break;
    case "last_month":
      baseUrl.searchParams.set("sort_by", "month");
      break;
  }

  if (jobType) baseUrl.searchParams.set("job_type", jobType);
  if (expLevel) baseUrl.searchParams.set("exp_level", expLevel);
  if (workType) baseUrl.searchParams.set("work_type", workType);

  try {
    const response = await performRequestWithGeoidFallback(baseUrl);
    const jobs = await response.json();

    if (!Array.isArray(jobs)) {
      console.warn("Unexpected jobs payload from Scrapingdog:", jobs);
      return [];
    }

    return jobs
      .map((job: any) => mapScrapingDogJob(job))
      .filter((job): job is ExternalJob => Boolean(job?.id));
  } catch (err) {
    if (err instanceof ExternalJobFetchError) {
      throw err;
    }
    throw new ExternalJobFetchError(
      "HTTP_ERROR",
      err instanceof Error ? err.message : "Unknown error fetching jobs"
    );
  }
}

async function performRequestWithGeoidFallback(url: URL): Promise<Response> {
  const primary = await fetchWithHandling(url);
  if (primary.ok) {
    return primary;
  }

  if (primary.status === 404 && url.searchParams.has("geoid")) {
    const fallbackUrl = new URL(url.toString());
    fallbackUrl.searchParams.delete("geoid");
    console.warn("Scrapingdog 404. Retrying without geoid:", fallbackUrl.toString());
    const fallback = await fetchWithHandling(fallbackUrl);
    if (fallback.ok) {
      return fallback;
    }
    throw createErrorFromResponse(fallback);
  }

  throw createErrorFromResponse(primary);
}

async function fetchWithHandling(url: URL): Promise<Response> {
  try {
    const res = await fetch(url.toString());
    if (!res.ok) {
      return res;
    }
    return res;
  } catch (err) {
    throw new ExternalJobFetchError(
      "HTTP_ERROR",
      err instanceof Error ? err.message : "Failed to contact Scrapingdog"
    );
  }
}

function createErrorFromResponse(res: Response): ExternalJobFetchError {
  if (RATE_LIMIT_STATUSES.has(res.status)) {
    return new ExternalJobFetchError(
      "RATE_LIMIT",
      `Scrapingdog rate limit reached (${res.status}).`,
      res.status
    );
  }

  return new ExternalJobFetchError(
    "HTTP_ERROR",
    `Scrapingdog responded with status ${res.status}.`,
    res.status
  );
}

function mapScrapingDogJob(job: any): ExternalJob | null {
  if (!job) return null;

  const id = job.job_id || job.id || job.job_link;
  if (!id) return null;

  const description =
    job.job_description || job.description || job.job_position || "";

  const metadata: Record<string, unknown> = {};
  const experienceLevel = job.experience_level || job.exp_level;
  if (experienceLevel) metadata.experienceLevel = experienceLevel;
  if (job.work_type) metadata.workType = job.work_type;
  if (job.industry) metadata.industry = job.industry;

  const normalized: ExternalJob = {
    id: String(id),
    title: job.job_position || job.title || "Untitled role",
    company: job.company_name || job.company || undefined,
    description,
    requirements: Array.isArray(job.requirements) ? job.requirements : [],
    location: job.job_location || job.location || undefined,
    type: job.job_type || job.type || undefined,
    salary: job.salary || job.compensation || null,
    url: job.job_link || job.apply_url || job.link || undefined,
    createdAt: job.job_posting_date || job.created_at || undefined,
    source: "linkedin",
    logo: job.company_logo_url || job.company_logo || null,
    hasApplied: false,
    metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
  };

  return normalized;
}
