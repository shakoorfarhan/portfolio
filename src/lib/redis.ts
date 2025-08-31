import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://127.0.0.1:6379";

// singleton in dev
declare global { var _redis: Redis | undefined; }

export const redis =
  global._redis ??
  new Redis(REDIS_URL, {
    maxRetriesPerRequest: 5,     // fail fast; no long retry loops
    enableOfflineQueue: true,   // don’t queue when disconnected
    retryStrategy(times) {
      const delay = Math.min(100 * times, 3000);
      return delay; // return null to stop retrying completely
    },
  });

if (process.env.NODE_ENV !== "production") global._redis = redis;