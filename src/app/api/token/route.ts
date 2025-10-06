// app/api/token/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { randomBytes } from "crypto";

export async function POST() {
  const sess = await getSession();
  if (!sess?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // generate random token
  const token = randomBytes(32).toString("hex");

  // save in DB
  await db.apiToken.create({
    data: {
      userId: sess.userId,
      token,
    },
  });

  return NextResponse.json({ token });
}

export async function GET() {
  const sess = await getSession();
  if (!sess?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ✅ Try to find an existing token
  const existing = await db.apiToken.findFirst({
    where: { userId: sess.userId },
  });

  if (existing) {
    return NextResponse.json({ token: existing.token });
  }

  // If not found, auto-generate one
  const { randomBytes } = await import("crypto");
  const token = randomBytes(32).toString("hex");

  await db.apiToken.create({
    data: { userId: sess.userId, token },
  });

  return NextResponse.json({ token });
}