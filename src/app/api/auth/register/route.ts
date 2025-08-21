// src/app/api/auth/register/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { hash } from "bcryptjs";
import { db } from "@/lib/db";                  // ← ensure this import path matches your project
import { createSessionValue } from "@/lib/session";

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 chars"),
  email: z.string().email("Valid email required"),
  password: z.string().min(8, "Password must be at least 8 chars"),
});

export async function POST(req: Request) {
  try {
    const ct = req.headers.get("content-type") || "";
    let body: unknown;

    if (ct.includes("application/json")) {
      body = await req.json();
    } else if (ct.includes("application/x-www-form-urlencoded")) {
      const fd = await req.formData();
      body = Object.fromEntries(fd.entries());
    } else {
      return NextResponse.json({ error: `Unsupported content-type: ${ct}` }, { status: 415 });
    }

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;

    // Is user taken?
    const exists = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (exists) {
      return NextResponse.json({ error: "User already exists" }, { status: 409 });
    }

    // Hash + create
    const passwordHash = await hash(password, 12);
    const user = await db.user.create({
      data: { name, email, passwordHash },
      select: { id: true, email: true, name: true },
    });

    // Session cookie
    const { cookieName, cookieValue, ttl } = await createSessionValue(user.id);
    const res = NextResponse.json({ user });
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
    // Log the real error to your terminal running `npm run dev`
    console.error("REGISTER_ERROR:", e);
    return NextResponse.json(
      { error: "Unexpected error", message: String(e?.message ?? e) },
      { status: 500 }
    );
  }
}