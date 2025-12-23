import { cookies } from "next/headers";
import { randomBytes, createHmac, timingSafeEqual } from "crypto";
import { getRedis } from "./redis";

const COOKIE = process.env.SESSION_COOKIE_NAME || "sid";
const SECRET = process.env.SESSION_COOKIE_SECRET || "dev-secret";
const TTL = Number(process.env.SESSION_TTL_SECONDS || 60 * 60 * 24 * 14); // 14d

function sign(value: string) {
  return createHmac("sha256", SECRET).update(value).digest("hex");
}
function seal(sessionId: string) {
  return `${sessionId}.${sign(sessionId)}`;
}
function unseal(value: string) {
  const [id, sig] = value.split(".");
  if (!id || !sig) return null;
  const good = sign(id);
  try {
    return timingSafeEqual(Buffer.from(sig), Buffer.from(good)) ? id : null;
  } catch {
    return null;
  }
}

async function ensureRedisReady(redis: any) {
  if (redis.status !== "ready") {
    throw new Error("Redis not connected");
  }
}

export async function createSessionValue(userId: string) {
  const redis = await getRedis();
  await ensureRedisReady(redis);
  const id = randomBytes(24).toString("hex");
  const key = `sess:${id}`;
  await redis.hset(key, { userId });
  await redis.expire(key, TTL);
  return { cookieName: COOKIE, cookieValue: seal(id), ttl: TTL };
}

export async function getSession() {
  try {
    const redis = await getRedis();
    const store = await cookies();
    const cookieVal = store.get(COOKIE)?.value;
    if (!cookieVal) return null;

    const id = unseal(cookieVal);
    if (!id) return null;

    const key = `sess:${id}`;
    const data = await redis.hgetall(key);
    if (!data || !data.userId) return null;

    await redis.expire(key, TTL);
    return { id, userId: data.userId };
  } catch (err: any) {
    // Gracefully degrade if Redis is unavailable so API routes don't 500
    console.warn("Session fetch failed; treating as logged out:", err?.message || err);
    return null;
  }
}

export async function deleteSession() {
  try {
    const redis = await getRedis();
    const store = await cookies();
    const cookieVal = store.get(COOKIE)?.value;
    if (!cookieVal) return;

    const id = unseal(cookieVal);
    if (!id) return;

    await redis.del(`sess:${id}`);

    store.set({
      name: COOKIE,
      value: "",
      path: "/",
      maxAge: 0,
    });
  } catch (err: any) {
    console.warn("Session delete failed:", err?.message || err);
  }
}
