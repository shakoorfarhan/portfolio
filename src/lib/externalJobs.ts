export async function fetchExternalJobs(field: string, page: number = 1, location: string = "remote") {
  const apiKey = process.env.SCRAPINGDOG_API_KEY;

  const url = `https://api.scrapingdog.com/linkedinjobs?api_key=${apiKey}&field=${encodeURIComponent(
    field
  )}&location=${encodeURIComponent(location)}&page=${page}&sort_by=day`;

  const res = await fetch(url);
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