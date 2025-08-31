// src/app/api/auth/login/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { compare } from "bcryptjs";
import { createSessionValue } from "@/lib/session";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let body: unknown;

    if (contentType.includes("application/json")) {
      body = await req.json();
    } else if (contentType.includes("application/x-www-form-urlencoded")) {
      const fd = await req.formData();
      body = Object.fromEntries(fd.entries());
    } else {
      return NextResponse.json(
        { error: `Unsupported content-type: ${contentType}` },
        { status: 415 }
      );
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    const user = await db.user.findUnique({
      where: { email },
      select: { id: true, email: true, name: true, passwordHash: true },
    });
    if (!user) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const ok = await compare(password, user.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    // 🔎 check if profile exists
    const profile = await db.userProfile.findUnique({
      where: { userId: user.id },
    });

    const { cookieName, cookieValue, ttl } = await createSessionValue(user.id);

    const res = NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name },
      redirect: profile ? "/dashboard" : "/profile", // ✅ decides where to send user
    });

    res.cookies.set({
      name: cookieName,
      value: cookieValue,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: ttl,
    });
    return res;
  } catch (e: any) {
    console.error("LOGIN_ERROR:", e);
    return NextResponse.json(
      { error: "Unexpected error", message: String(e?.message ?? e) },
      { status: 500 }
    );
  }
}