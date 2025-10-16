// lib/redis.ts
import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://127.0.0.1:6379";

declare global {
  var _redis: Redis | undefined;
}

let redisInstance: Redis | null = null;
let redisReady = false;

export async function getRedis(): Promise<Redis> {
  if (redisInstance && redisReady) return redisInstance;

  const options = {
    maxRetriesPerRequest: 5,
    enableOfflineQueue: true,
    retryStrategy(times: number) {
      const delay = Math.min(100 * times, 3000);
      console.warn(`🔁 Redis reconnect attempt ${times}, waiting ${delay}ms`);
      return delay;
    },
  };

  const client = new Redis(REDIS_URL, options);

  client.on("connect", () => console.log(`✅ Redis connected to ${REDIS_URL}`));
  client.on("ready", () => {
    redisReady = true;
    console.log("🟢 Redis ready to use");
  });
  client.on("error", (err) => console.error("❌ Redis error:", err.message));
  client.on("close", () => {
    redisReady = false;
    console.warn("⚠️ Redis connection closed");
  });

  redisInstance = client;

  // Wait up to 5 seconds for Redis to become ready
  let retries = 0;
  while (!redisReady && retries < 10) {
    await new Promise((r) => setTimeout(r, 500));
    retries++;
  }

  if (!redisReady) {
    console.warn("⚠️ Redis not ready after 5s — continuing anyway");
  }

  return client;
}