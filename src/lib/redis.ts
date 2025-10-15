// lib/redis.ts
import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://127.0.0.1:6379";

declare global {
  var _redis: Redis | undefined;
}

let redisInstance: Redis;

export function getRedis(): Redis {
  if (redisInstance) return redisInstance;

  if (process.env.NODE_ENV !== "production") {
    if (!global._redis) {
      global._redis = new Redis(REDIS_URL, {
        maxRetriesPerRequest: 5,
        enableOfflineQueue: true,
        retryStrategy(times) {
          const delay = Math.min(100 * times, 3000);
          return delay;
        },
      });
    }
    redisInstance = global._redis;
  } else {
    redisInstance = new Redis(REDIS_URL, {
      maxRetriesPerRequest: 5,
      enableOfflineQueue: true,
      retryStrategy(times) {
        const delay = Math.min(100 * times, 3000);
        return delay;
      },
    });
  }

  return redisInstance;
}