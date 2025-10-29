import { createHash } from "crypto";
import type { Redis } from "ioredis";
import { getRedis } from "./redis";

const CACHE_PREFIX = process.env.REDIS_CACHE_PREFIX || "portfolio";

function hashSegment(input: string) {
  return createHash("sha1").update(input).digest("hex");
}

async function resolveClient(): Promise<Redis | null> {
  try {
    return await getRedis();
  } catch (err) {
    console.warn("⚠️ Redis unavailable, skipping cache:", err instanceof Error ? err.message : err);
    return null;
  }
}

export const CacheKeys = {
  jobSearch: (canonicalParams: string) =>
    `${CACHE_PREFIX}:job-search:${hashSegment(canonicalParams)}`,
  dashboard: (userId: string) => `${CACHE_PREFIX}:user:${userId}:dashboard`,
  profileSnapshot: (userId: string) => `${CACHE_PREFIX}:user:${userId}:profile`,
  analyticsInsights: (skills: string[], regions: { label: string; query: string }[]) => {
    const skillKey = skills
      .map((skill) => skill.toLowerCase().trim())
      .filter(Boolean)
      .sort()
      .join("|");

    const regionKey = regions
      .map((region) =>
        `${(region.label || "").toLowerCase().trim()}::${region.query.toLowerCase().trim()}`
      )
      .filter(Boolean)
      .sort()
      .join("|");

    return `${CACHE_PREFIX}:analytics:${hashSegment(`${skillKey}::${regionKey}`)}`;
  },
};

export const CacheTTL = {
  jobSearch: 60 * 5, // 5 minutes
  userSnapshot: 60, // 1 minute
  analyticsInsights: 60 * 10, // 10 minutes
};

export async function getCachedJSON<T>(key: string): Promise<T | null> {
  const client = await resolveClient();
  if (!client) return null;

  try {
    const value = await client.get(key);
    if (!value) return null;
    return JSON.parse(value) as T;
  } catch (err) {
    console.warn(`⚠️ Failed to read cache key ${key}:`, err instanceof Error ? err.message : err);
    return null;
  }
}

export async function setCachedJSON(
  key: string,
  value: unknown,
  ttlSeconds: number
): Promise<void> {
  const client = await resolveClient();
  if (!client) return;

  try {
    const payload = JSON.stringify(value);
    if (ttlSeconds > 0) {
      await client.set(key, payload, "EX", ttlSeconds);
    } else {
      await client.set(key, payload);
    }
  } catch (err) {
    console.warn(`⚠️ Failed to write cache key ${key}:`, err instanceof Error ? err.message : err);
  }
}

export async function deleteCache(key: string): Promise<void> {
  const client = await resolveClient();
  if (!client) return;

  try {
    await client.del(key);
  } catch (err) {
    console.warn(`⚠️ Failed to delete cache key ${key}:`, err instanceof Error ? err.message : err);
  }
}

export async function withCache<T>(
  key: string,
  ttlSeconds: number,
  resolve: () => Promise<T>,
  options: { revalidate?: boolean } = {}
): Promise<T> {
  if (!options.revalidate) {
    const cached = await getCachedJSON<T>(key);
    if (cached !== null) return cached;
  }

  const value = await resolve();
  if (value !== undefined) {
    await setCachedJSON(key, value, ttlSeconds);
  }
  return value;
}

export async function invalidateUserSnapshots(userId: string): Promise<void> {
  await Promise.allSettled([
    deleteCache(CacheKeys.dashboard(userId)),
    deleteCache(CacheKeys.profileSnapshot(userId)),
  ]);
}
