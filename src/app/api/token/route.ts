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