import { db } from "./db";
import type { Prisma } from "@prisma/client";
import type { ExternalJob } from "./externalJobs";

const DEFAULT_PAGE_SIZE = 20;
const DEFAULT_PERSIST_LIMIT = Number.parseInt(
  process.env.JOB_CACHE_PERSIST_LIMIT || "50",
  10
);

type PersistContext = {
  skill: string;
  region: string;
  total?: number;
  page?: number;
  persistLimit?: number;
};

type FetchCacheOptions = {
  skill: string;
  region: string;
  page?: number;
  pageSize?: number;
  fallbackSkills?: string[];
};

type RegionAggregateInput = {
  skill: string;
  regions: { key: string; label: string }[];
  minimumFreshnessHours?: number;
};

type CachedJobRecord = Prisma.CachedJobGetPayload<Prisma.CachedJobDefaultArgs>;

export type CachedJobsPayload = {
  jobs: ExternalJob[];
  total: number;
  source: "cache";
  meta: {
    matchedSkill: string | null;
    matchedRegion: string | null;
  };
};

function normalizeKey(value: string): string {
  return value?.toLowerCase().trim() || "";
}

export function normalizeSkill(value: string): string {
  return normalizeKey(value);
}

export function normalizeRegion(value: string): string {
  return normalizeKey(value);
}

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value;
  }
  const parsed = new Date(value as string);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

function toPrismaMetadata(
  metadata: ExternalJob["metadata"]
): Prisma.InputJsonValue | undefined {
  if (metadata === undefined || metadata === null) return undefined;
  return metadata as Prisma.InputJsonValue;
}

function fromPrismaMetadata(
  metadata: Prisma.JsonValue | null | undefined
): Record<string, unknown> | undefined {
  if (metadata === null || metadata === undefined) return undefined;
  if (typeof metadata === "object") {
    return metadata as Record<string, unknown>;
  }
  return undefined;
}

function mapExternalJob(job: ExternalJob): {
  title: string;
  company: string | null;
  description: string | null;
  requirements: string[];
  location: string | null;
  type: string | null;
  salary: string | null;
  url: string | null;
  source: string | null;
  logo: string | null;
  postedAt: Date | null;
  metadata?: Prisma.InputJsonValue;
} {
  const postedAt = toDate(job.createdAt);
  return {
    title: job.title || "Untitled role",
    company: job.company || null,
    description: job.description || null,
    requirements: Array.isArray(job.requirements) ? job.requirements : [],
    location: job.location || null,
    type: job.type || null,
    salary: job.salary || null,
    url: job.url || null,
    source: job.source || null,
    logo: job.logo || null,
    postedAt,
    metadata: toPrismaMetadata(job.metadata),
  };
}

function serializeCachedJob(job: CachedJobRecord): ExternalJob {
  const createdAt =
    job.postedAt?.toISOString() ||
    job.lastSeenAt.toISOString() ||
    job.firstSeenAt.toISOString();
  return {
    id: job.externalId,
    title: job.title,
    company: job.company ?? undefined,
    description: job.description ?? undefined,
    requirements: job.requirements ?? [],
    location: job.location ?? undefined,
    type: job.type ?? undefined,
    salary: job.salary ?? undefined,
    url: job.url ?? undefined,
    source: job.source ?? "cache",
    logo: job.logo ?? undefined,
    createdAt,
    hasApplied: false,
    metadata: fromPrismaMetadata(job.metadata),
  };
}

export async function persistJobResults(
  jobs: ExternalJob[],
  context: PersistContext
): Promise<void> {
  if (!jobs || jobs.length === 0) return;

  const skillKey = normalizeSkill(context.skill);
  const regionKey = normalizeRegion(context.region);

  if (!skillKey && !regionKey) return;

  const sliceLimit = Math.max(
    1,
    context.persistLimit || DEFAULT_PERSIST_LIMIT
  );
  const slice = jobs.slice(0, sliceLimit);
  const now = new Date();
  const totalMatches = context.total ?? slice.length;

  await db.$transaction(async (tx) => {
    for (const job of slice) {
      if (!job?.id) continue;
      const mapped = mapExternalJob(job);

      const record = await tx.cachedJob.upsert({
        where: { externalId: job.id },
        update: {
          ...mapped,
          lastSeenAt: now,
        },
        create: {
          externalId: job.id,
          ...mapped,
        },
      });

      await tx.cachedJobContext.upsert({
        where: {
          jobId_skillKey_regionKey: {
            jobId: record.id,
            skillKey,
            regionKey,
          },
        },
        update: {
          fetchedAt: now,
          totalMatches,
          skillLabel: context.skill,
          regionLabel: context.region,
        },
        create: {
          jobId: record.id,
          skillKey,
          skillLabel: context.skill,
          regionKey,
          regionLabel: context.region,
          fetchedAt: now,
          totalMatches,
        },
      });
    }
  });
}

export async function fetchJobsFromCache(
  options: FetchCacheOptions
): Promise<CachedJobsPayload | null> {
  const skillKey = normalizeSkill(options.skill);
  const regionKey = normalizeRegion(options.region);
  const page = Math.max(options.page ?? 1, 1);
  const pageSize = Math.max(options.pageSize ?? DEFAULT_PAGE_SIZE, 1);
  const skip = (page - 1) * pageSize;

  const wherePrimary: any = {};
  if (skillKey) wherePrimary.skillKey = skillKey;
  if (regionKey) wherePrimary.regionKey = regionKey;

  const [contexts, total] = await db.$transaction([
    db.cachedJobContext.findMany({
      where: wherePrimary,
      orderBy: [
        { fetchedAt: "desc" },
        { job: { lastSeenAt: "desc" } },
      ],
      skip,
      take: pageSize,
      include: { job: true },
    }),
    db.cachedJobContext.count({ where: wherePrimary }),
  ]);

  if (contexts.length > 0) {
    return {
      jobs: contexts
        .map((ctx) => (ctx.job ? serializeCachedJob(ctx.job) : null))
        .filter(Boolean) as ExternalJob[],
      total,
      source: "cache",
      meta: {
        matchedSkill: skillKey || null,
        matchedRegion: regionKey || null,
      },
    };
  }

  const fallbackSkills = options.fallbackSkills
    ?.map(normalizeSkill)
    .filter(Boolean)
    .filter((value, index, arr) => arr.indexOf(value) === index);

  if (!fallbackSkills || fallbackSkills.length === 0) {
    return null;
  }

  for (const fallbackSkill of fallbackSkills) {
    const whereFallback: any = { skillKey: fallbackSkill };
    if (regionKey) whereFallback.regionKey = regionKey;

    const [fallbackContexts, fallbackTotal] = await db.$transaction([
      db.cachedJobContext.findMany({
        where: whereFallback,
        orderBy: [
          { fetchedAt: "desc" },
          { job: { lastSeenAt: "desc" } },
        ],
        skip,
        take: pageSize,
        include: { job: true },
      }),
      db.cachedJobContext.count({ where: whereFallback }),
    ]);

    if (fallbackContexts.length > 0) {
      return {
        jobs: fallbackContexts
          .map((ctx) => (ctx.job ? serializeCachedJob(ctx.job) : null))
          .filter(Boolean) as ExternalJob[],
        total: fallbackTotal,
        source: "cache",
        meta: {
          matchedSkill: fallbackSkill,
          matchedRegion: regionKey || null,
        },
      };
    }
  }

  return null;
}

export async function getCachedRegionTotals({
  skill,
  regions,
  minimumFreshnessHours,
}: RegionAggregateInput): Promise<
  Array<{ regionKey: string; label: string; total: number }>
> {
  const skillKey = normalizeSkill(skill);
  if (!skillKey || !regions || regions.length === 0) {
    return [];
  }

  const afterDate =
    minimumFreshnessHours && minimumFreshnessHours > 0
      ? new Date(Date.now() - minimumFreshnessHours * 60 * 60 * 1000)
      : null;

  return Promise.all(
    regions.map(async ({ key, label }) => {
      const regionKey = normalizeRegion(key);
      const where: any = {
        skillKey,
        regionKey,
      };
      if (afterDate) {
        where.fetchedAt = { gte: afterDate };
      }
      const total = await db.cachedJobContext.count({ where });
      return {
        regionKey,
        label,
        total,
      };
    })
  );
}
