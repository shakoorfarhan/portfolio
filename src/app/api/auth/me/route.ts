// src/app/api/auth/me/route.ts
import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db"; // ✅ use your existing Prisma client wrapper

export async function GET() {
  const sess = await getSession();
  if (!sess) return NextResponse.json({ user: null });

  const user = await db.user.findUnique({
    where: { id: sess.userId },
    select: { id: true, email: true, name: true },
  });
  
  return NextResponse.json({ user });
}