// lib/redis.ts
import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://127.0.0.1:6379";

declare global {
  // Prevent hot-reload issues in dev
  var _redis: Redis | undefined;
}

let redisInstance: Redis;

export function getRedis(): Redis {
  if (redisInstance) return redisInstance;

  const create = () =>
    new Redis(REDIS_URL, {
      maxRetriesPerRequest: 5,
      enableOfflineQueue: true,
      reconnectOnError: () => true,
      retryStrategy(times) {
        const delay = Math.min(times * 200, 3000);
        return delay;
      },
    });

  if (process.env.NODE_ENV !== "production") {
    if (!global._redis) {
      global._redis = create();
      global._redis.on("connect", () => console.log("✅ Redis connected"));
      global._redis.on("error", (err) =>
        console.error("Redis error:", err.message)
      );
    }
    redisInstance = global._redis;
  } else {
    redisInstance = create();
    redisInstance.on("connect", () => console.log("✅ Redis connected"));
    redisInstance.on("error", (err) =>
      console.error("Redis error:", err.message)
    );
  }

  return redisInstance;
}