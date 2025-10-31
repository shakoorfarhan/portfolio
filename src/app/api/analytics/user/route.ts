import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import type { Prisma } from "@prisma/client";

type ActivityCategory = "easy" | "external" | "other";

type ActivityRecord = {
  id: string;
  jobTitle: string;
  company: string;
  status: string;
  category: ActivityCategory;
  skill: string;
  region: string;
  appliedAt: Date;
  source: "tracked" | "application";
};

type CachedJobWithContexts = Prisma.CachedJobGetPayload<{
  include: {
    contexts: {
      select: {
        skillLabel: true;
        regionLabel: true;
        totalMatches: true;
        fetchedAt: true;
      };
      orderBy: { fetchedAt: "desc" };
      take: 4;
    };
  };
}>;

const HOURS_DEFAULT = 24;
const HOURS_MIN = 1;
const HOURS_MAX = 24 * 7;

const UNKNOWN_SKILL = "Unlabelled skill";
const UNKNOWN_REGION = "Unmapped region";

function clampWindowHours(value: number | null): number {
  if (!Number.isFinite(value)) return HOURS_DEFAULT;
  return Math.min(Math.max(value as number, HOURS_MIN), HOURS_MAX);
}

function normalizeRegionLabel(value?: string | null): string {
  if (!value) return UNKNOWN_REGION;
  const trimmed = value.trim();
  if (!trimmed) return UNKNOWN_REGION;
  return trimmed
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .replace(/\s+/g, " ");
}

function determineCategoryFromStatus(status?: string | null): ActivityCategory {
  const normalized = (status || "").toLowerCase();
  if (normalized === "applied") return "easy";
  if (normalized === "apply_clicked") return "external";
  return "other";
}

function matchSkillFromText(skills: string[], text: string | null | undefined): string | undefined {
  if (!text) return undefined;
  const haystack = text.toLowerCase();
  for (const raw of skills) {
    const skill = raw.trim();
    if (!skill) continue;
    if (haystack.includes(skill.toLowerCase())) {
      return skill;
    }
  }
  return undefined;
}

function chooseContext(
  contexts: CachedJobWithContexts["contexts"]
): CachedJobWithContexts["contexts"][number] | undefined {
  if (!contexts || contexts.length === 0) return undefined;
  let best = contexts[0];
  for (const ctx of contexts.slice(1)) {
    const bestScore = best.totalMatches ?? 0;
    const candidateScore = ctx.totalMatches ?? 0;
    if (candidateScore > bestScore) {
      best = ctx;
    }
  }
  return best;
}

type TimelineBucket = {
  timestamp: number;
  label: string;
  easy: number;
  external: number;
  other: number;
};

function addToTimeline(map: Map<number, TimelineBucket>, record: ActivityRecord): void {
  const hourMs = 60 * 60 * 1000;
  const bucketTime = Math.floor(record.appliedAt.getTime() / hourMs) * hourMs;
  let bucket = map.get(bucketTime);
  if (!bucket) {
    const label = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(bucketTime));
    bucket = { timestamp: bucketTime, label, easy: 0, external: 0, other: 0 };
    map.set(bucketTime, bucket);
  }
  bucket[record.category] += 1;
}

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(req.url);
    const hoursParam = Number.parseInt(url.searchParams.get("hours") ?? "", 10);
    const windowHours = clampWindowHours(Number.isFinite(hoursParam) ? hoursParam : null);
    const since = new Date(Date.now() - windowHours * 60 * 60 * 1000);

    const [profile, trackedJobs, applications] = await Promise.all([
      db.userProfile.findUnique({
        where: { userId: session.userId },
        select: { skills: true },
      }),
      db.trackedJob.findMany({
        where: {
          userId: session.userId,
          createdAt: { gte: since },
        },
        orderBy: { createdAt: "desc" },
      }),
      db.application.findMany({
        where: {
          userId: session.userId,
          appliedDate: { gte: since },
        },
        include: {
          jobPosting: true,
        },
        orderBy: { appliedDate: "desc" },
      }),
    ]);

    const profileSkills =
      profile?.skills?.filter((skill): skill is string => typeof skill === "string") ?? [];

    const jobUrls = Array.from(
      new Set(
        trackedJobs
          .map((job) => job.jobUrl?.trim())
          .filter((url): url is string => Boolean(url))
      )
    );

    const cachedJobs = jobUrls.length
      ? await db.cachedJob.findMany({
          where: { url: { in: jobUrls } },
          include: {
            contexts: {
              select: {
                skillLabel: true,
                regionLabel: true,
                totalMatches: true,
                fetchedAt: true,
              },
              orderBy: { fetchedAt: "desc" },
              take: 4,
            },
          },
        })
      : [];

    const cachedByUrl = new Map<string, CachedJobWithContexts>();
    for (const cached of cachedJobs) {
      if (!cached.url) continue;
      if (!cachedByUrl.has(cached.url)) {
        cachedByUrl.set(cached.url, cached);
      }
    }

    const records: ActivityRecord[] = [];

    for (const job of trackedJobs) {
      const category = determineCategoryFromStatus(job.status);
      const cached = job.jobUrl ? cachedByUrl.get(job.jobUrl) : undefined;
      const context = cached ? chooseContext(cached.contexts) : undefined;

      const skillFromContext = context?.skillLabel?.trim();
      const skillFromTitle = matchSkillFromText(profileSkills, job.jobTitle);
      const resolvedSkill =
        skillFromContext ?? skillFromTitle ?? UNKNOWN_SKILL;

      const resolvedRegion = normalizeRegionLabel(context?.regionLabel);

      records.push({
        id: job.id,
        jobTitle: job.jobTitle,
        company: job.company,
        status: job.status,
        category,
        skill: resolvedSkill,
        region: resolvedRegion,
        appliedAt: job.createdAt,
        source: "tracked",
      });
    }

    for (const application of applications) {
      const jobTitle = application.jobPosting?.title ?? "Application";
      const jobCompany = application.jobPosting?.company ?? "Unknown company";

      const skillFromTitle = matchSkillFromText(profileSkills, jobTitle);
      const skillFromRequirements = matchSkillFromText(
        profileSkills,
        Array.isArray(application.jobPosting?.requirements)
          ? application.jobPosting?.requirements.join(" ")
          : undefined
      );

      const resolvedSkill =
        skillFromTitle ?? skillFromRequirements ?? UNKNOWN_SKILL;

      const resolvedRegion = normalizeRegionLabel(
        application.jobPosting?.location
      );

      records.push({
        id: application.id,
        jobTitle,
        company: jobCompany,
        status: application.status,
        category: "easy",
        skill: resolvedSkill,
        region: resolvedRegion,
        appliedAt: application.appliedDate,
        source: "application",
      });
    }

    const summary = records.reduce(
      (acc, record) => {
        acc.total += 1;
        if (record.category === "easy") acc.easy += 1;
        else if (record.category === "external") acc.external += 1;
        else acc.other += 1;
        return acc;
      },
      { total: 0, easy: 0, external: 0, other: 0 }
    );

    const skillMap = new Map<string, number>();
    const regionMap = new Map<string, number>();
    const timelineMap = new Map<number, TimelineBucket>();

    for (const record of records) {
      skillMap.set(record.skill, (skillMap.get(record.skill) ?? 0) + 1);
      regionMap.set(record.region, (regionMap.get(record.region) ?? 0) + 1);
      addToTimeline(timelineMap, record);
    }

    const rankDescending = (entries: Array<[string, number]>) =>
      entries
        .filter(([, total]) => total > 0)
        .sort((a, b) => b[1] - a[1]);

    const topSkills = rankDescending(Array.from(skillMap.entries())).map(
      ([label, total]) => ({ label, total })
    );

    const topRegions = rankDescending(Array.from(regionMap.entries())).map(
      ([label, total]) => ({ label, total })
    );

    const timeline = Array.from(timelineMap.values())
      .sort((a, b) => a.timestamp - b.timestamp)
      .map(({ timestamp, ...rest }) => ({
        ...rest,
        iso: new Date(timestamp).toISOString(),
      }));

    const recent = records
      .slice()
      .sort((a, b) => b.appliedAt.getTime() - a.appliedAt.getTime())
      .slice(0, 10)
      .map((item) => ({
        id: item.id,
        jobTitle: item.jobTitle,
        company: item.company,
        status: item.status,
        category: item.category,
        skill: item.skill,
        region: item.region,
        appliedAt: item.appliedAt.toISOString(),
        source: item.source,
      }));

    return NextResponse.json({
      windowHours,
      summary,
      totals: summary,
      topSkills,
      topRegions,
      timeline,
      recent,
      generatedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("USER_ANALYTICS_ERROR:", err);
    return NextResponse.json(
      { error: "Unable to compute user analytics" },
      { status: 500 }
    );
  }
}
