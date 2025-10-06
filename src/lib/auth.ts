// lib/auth.ts
import { db } from "@/lib/db";

export async function getUserFromToken(authHeader?: string | null) {
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.split(" ")[1];
  const apiToken = await db.apiToken.findUnique({ where: { token } });
  return apiToken ? apiToken.userId : null;
}