// src/app/api/auth/register/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { hash } from "bcryptjs";
import { db } from "@/lib/db";
import { createSessionValue } from "@/lib/session";
import { createErrorResponse, parseRequestBody } from "@/lib/api-response";

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 chars"),
  email: z.string().email("Valid email required"),
  password: z.string().min(8, "Password must be at least 8 chars"),
});

export async function POST(req: Request) {
  try {
    const result = await parseRequestBody(req, registerSchema);
    if (!result.success) return result.response;

    const { name, email, password } = result.data;

    // Check existing user
    const exists = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (exists) {
      return createErrorResponse(409, "User already exists", {
        code: "user_exists",
        details: {
          fieldErrors: {
            email: ["An account with this email already exists"],
          },
        },
      });
    }

    // Hash + create user
    const passwordHash = await hash(password, 12);
    const user = await db.user.create({
      data: { name, email, passwordHash },
      select: { id: true, email: true, name: true },
    });

    // Create session cookie
    const { cookieName, cookieValue, ttl } = await createSessionValue(user.id);
    const res = NextResponse.json({
      user,
      redirect: "/profile", // always send first-time users to profile setup
    });

    res.cookies.set({
      name: cookieName,
      value: cookieValue,
      httpOnly: true,
      secure: process.env.COOKIE_SECURE === "true", // ✅ configurable
      sameSite: "lax",
      path: "/",
      maxAge: ttl,
    });

    return res;
  } catch (e: any) {
    console.error("REGISTER_ERROR:", e);
    return createErrorResponse(500, "Unexpected error", {
      code: "server_error",
      details: { message: String(e?.message ?? e) },
    });
  }
}
