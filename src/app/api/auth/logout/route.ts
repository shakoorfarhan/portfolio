import { NextResponse } from "next/server";
import { deleteSession } from "@/lib/session";

export async function POST() {
  await deleteSession();
  const res = NextResponse.json({ ok: true });
  return res; // cookie is cleared inside deleteSession()
}