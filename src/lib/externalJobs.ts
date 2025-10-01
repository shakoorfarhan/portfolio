import { GEO_ID_MAP } from "./geoIds";

export async function fetchExternalJobs(
  field: string,
  page: number = 1,
  location: string = "remote",
  timeFilter: string = "all",
  jobType?: string,
  expLevel?: string,
  workType?: string,
  geoid?: string // optional now
) {
  const apiKey = process.env.SCRAPINGDOG_API_KEY;

  // Resolve geoid from lookup if not explicitly given
  const normalizedLocation = location.trim().toLowerCase();

  const resolvedGeoid = GEO_ID_MAP[normalizedLocation] || "92000000"; 

  const baseUrl = new URL("https://api.scrapingdog.com/linkedinjobs");
  baseUrl.searchParams.set("api_key", apiKey!);
  baseUrl.searchParams.set("field", field);
  baseUrl.searchParams.set("location", location);
  baseUrl.searchParams.set("page", page.toString());
  baseUrl.searchParams.set("geoid", resolvedGeoid);

  console.log("Fetching jobs with URL:", baseUrl.toString());
  // Map time filter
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

  const res = await fetch(baseUrl.toString());
  if (!res.ok) {
    throw new Error(`Scrapingdog error: ${res.status}`);
  }

  const jobs = await res.json();

  return jobs.map((job: any) => ({
    id: job.job_id,
    title: job.job_position,
    company: job.company_name,
    description: job.job_position,
    requirements: [],
    location: job.job_location,
    type: job.job_type || "N/A",
    salary: job.salary || null,
    url: job.job_link,
    createdAt: job.job_posting_date,
    source: "linkedin",
    logo: job.company_logo_url || null,
    hasApplied: false,
  }));
}