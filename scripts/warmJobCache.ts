import { fetchExternalJobs, ExternalJobFetchError } from "../src/lib/externalJobs";
import { persistJobResults } from "../src/lib/jobCache";
import { db } from "../src/lib/db";
import { sendEmail } from "../src/lib/email";
import {
  JobDigestEntry,
  renderJobDigestEmail,
} from "../src/lib/emailTemplates";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const DEFAULT_REGIONS = [
  "Remote",
  "United States",
  "Canada",
  "United Kingdom",
  "Germany",
  "Netherlands",
  "India",
];

const SKILL_GROUPS: Record<string, string[]> = {
  frontend: ["React", "Next.js", "Frontend Developer"],
  backend: ["Backend Developer", "Node.js", "Python"],
  devops: ["DevOps Engineer", "Site Reliability Engineer", "Kubernetes"],
};

const parseList = (value: string | undefined, fallback: string[]): string[] => {
  if (!value) return fallback;
  const parts = value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : fallback;
};

const regions = parseList(process.env.WARM_JOB_REGIONS, DEFAULT_REGIONS);
const pagesPerCombo = Math.max(parseInt(process.env.WARM_JOB_PAGES ?? "2", 10), 1);
const requestDelayMs = Math.max(parseInt(process.env.WARM_JOB_DELAY_MS ?? "1500", 10), 0);
const digestContextLimit = Math.max(
  parseInt(process.env.JOB_DIGEST_CONTEXT_LIMIT ?? "60", 10),
  1
);
const runStartedAt = new Date();

type SkillCombo = {
  category: string;
  skill: string;
  region: string;
};

const buildCombos = (): SkillCombo[] => {
  const combos: SkillCombo[] = [];

  for (const [category, skills] of Object.entries(SKILL_GROUPS)) {
    for (const skill of skills) {
      for (const region of regions) {
        combos.push({ category, skill, region });
      }
    }
  }

  return combos;
};

async function warmCombination({ skill, region, category }: SkillCombo): Promise<void> {
  console.log(`→ Fetching ${category} skill "${skill}" for ${region}`);

  for (let page = 1; page <= pagesPerCombo; page += 1) {
    try {
      const jobs = await fetchExternalJobs(skill, page, region, "last_24h");

      if (!jobs.length) {
        console.log(`  • Page ${page}: no jobs returned (stopping pagination).`);
        break;
      }

      await persistJobResults(jobs, {
        skill,
        region,
        total: jobs.length,
        page,
        persistLimit: jobs.length,
      });

      console.log(`  • Stored ${jobs.length} jobs (page ${page}/${pagesPerCombo}).`);

      if (requestDelayMs > 0) {
        await sleep(requestDelayMs);
      }
    } catch (err: unknown) {
      if (err instanceof ExternalJobFetchError) {
        console.error(
          `  ! Scrapingdog error on page ${page}: ${err.message} [${err.code}]`
        );
        if (err.code === "RATE_LIMIT" || err.code === "NO_API_KEY") {
          throw err;
        }
        break;
      }

      console.error(`  ! Unexpected error on page ${page}:`, err);
      throw err;
    }
  }
}

async function collectNewJobsSince(
  since: Date,
  fallbackUrl: string
): Promise<JobDigestEntry[]> {
  const contexts = await db.cachedJobContext.findMany({
    where: {
      fetchedAt: { gte: since },
      job: {
        firstSeenAt: { gte: since },
      },
    },
    include: { job: true },
    orderBy: {
      job: { firstSeenAt: "desc" },
    },
    take: digestContextLimit,
  });

  const jobMap = new Map<
    string,
    { entry: JobDigestEntry; regions: Set<string> }
  >();

  for (const context of contexts) {
    const job = context.job;
    if (!job) continue;

    const jobId = job.id;
    const regionLabel = context.regionLabel || context.regionKey || "Global";
    const existing = jobMap.get(jobId);

    if (existing) {
      existing.regions.add(regionLabel);
      continue;
    }

    const entry: JobDigestEntry = {
      title: job.title,
      company: job.company ?? undefined,
      location: job.location ?? undefined,
      region: regionLabel,
      url: job.url ?? fallbackUrl,
    };

    jobMap.set(jobId, { entry, regions: new Set([regionLabel]) });
  }

  return Array.from(jobMap.values()).map(({ entry, regions }) => ({
    ...entry,
    region: Array.from(regions).join(" • "),
  }));
}

async function sendJobDigestEmails() {
  const dashboardUrl = `${process.env.APP_URL ?? "http://localhost:3000"}/dashboard`;
  const digestJobs = await collectNewJobsSince(runStartedAt, dashboardUrl);

  if (digestJobs.length === 0) {
    console.log("No newly discovered jobs during this run. Skipping email digest.");
    return;
  }

  const users = await db.user.findMany({
    select: { email: true, name: true },
  });

  if (users.length === 0) {
    console.log("No users found to notify. Skipping email digest.");
    return;
  }

  console.log(
    `Sending job digest email for ${digestJobs.length} new jobs to ${users.length} user(s).`
  );

  const generatedAt = new Date();

  for (const user of users) {
    const html = renderJobDigestEmail({
      name: user.name,
      jobs: digestJobs,
      dashboardUrl,
      generatedAt,
    });

    try {
      await sendEmail(user.email, "Fresh roles spotted on JobPilot", html);
      console.log(`  • Sent job digest email to ${user.email}`);
    } catch (err) {
      console.error(`  ! Failed to send job digest email to ${user.email}:`, err);
    }
  }
}

async function main() {
  const combos = buildCombos();
  console.log(`Starting warm job cache run for ${combos.length} combinations.`);

  const summary = {
    attempted: 0,
    succeeded: 0,
    aborted: false,
  };

  for (const combo of combos) {
    summary.attempted += 1;

    try {
      await warmCombination(combo);
      summary.succeeded += 1;
    } catch (err: unknown) {
      if (err instanceof ExternalJobFetchError && err.code === "RATE_LIMIT") {
        console.error("Rate limit reached. Aborting remaining combinations.");
        summary.aborted = true;
        break;
      }

      if (err instanceof ExternalJobFetchError && err.code === "NO_API_KEY") {
        console.error("Scrapingdog API key missing. Aborting run.");
        summary.aborted = true;
        break;
      }

      console.error("Fatal error while warming cache:", err);
      summary.aborted = true;
      break;
    }
  }

  console.log(
    `Finished warm job cache run. Successful: ${summary.succeeded}/${summary.attempted}${
      summary.aborted ? " (aborted early)" : ""
    }.`
  );

  await sendJobDigestEmails();
}

main()
  .catch((err) => {
    console.error("Warm job cache run failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect().catch(() => null);
  });
