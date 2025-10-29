import { getRedis } from "@/lib/redis";

export interface RateLimitOptions {
  limit: number;
  window: number; // seconds
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  retryAfter: number;
}

const PREFIX = "ratelimit";

export async function enforceRateLimit(
  identifier: string,
  options: RateLimitOptions
): Promise<RateLimitResult> {
  const { limit, window } = options;
  try {
    const redis = await getRedis();
    const key = `${PREFIX}:${identifier}`;

    const current = await redis.incr(key);
    if (current === 1) {
      await redis.expire(key, window);
    }

    const ttl = await redis.ttl(key);
    const retryAfter = ttl >= 0 ? ttl : window;

    if (current > limit) {
      return {
        success: false,
        limit,
        remaining: 0,
        retryAfter,
      };
    }

    return {
      success: true,
      limit,
      remaining: Math.max(0, limit - current),
      retryAfter,
    };
  } catch (err) {
    console.warn("RATE_LIMIT_FALLBACK", err);
    return {
      success: true,
      limit,
      remaining: limit,
      retryAfter: 0,
    };
  }
}

export function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const ip = xff.split(",")[0]?.trim();
    if (ip) return ip;
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp;
  const forwarded = req.headers.get("forwarded");
  if (forwarded) {
    const match = forwarded.match(/for=([^;]+)/);
    if (match?.[1]) {
      return match[1].replace(/^"|"$/g, "");
    }
  }
  return "unknown";
}
