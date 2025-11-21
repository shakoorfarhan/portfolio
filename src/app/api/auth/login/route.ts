// src/app/api/auth/login/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { compare } from "bcryptjs";
import { createSessionValue } from "@/lib/session";
import { createErrorResponse, parseRequestBody } from "@/lib/api-response";
import { enforceRateLimit, getClientIp } from "@/lib/rateLimiter";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .max(254, "Email is too long")
    .email("Please enter a valid email")
    .transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(64, "Password must be 64 characters or less")
    .refine((value) => !/\s/.test(value), {
      message: "Password cannot contain spaces",
    }),
});

export async function POST(req: Request) {
  try {
    const rate = await enforceRateLimit(`auth:login:${getClientIp(req)}`, {
      limit: 10,
      window: 60,
    });
    if (!rate.success) {
      const response = createErrorResponse(429, "Too many login attempts. Please try again soon.", {
        code: "too_many_requests",
        details: { retryAfter: rate.retryAfter },
      });
      response.headers.set("Retry-After", String(rate.retryAfter));
      return response;
    }

    const parsed = await parseRequestBody(req, loginSchema);
    if (!parsed.success) return parsed.response;

    const { email, password } = parsed.data;

    const user = await db.user.findUnique({
      where: { email },
      select: { id: true, email: true, name: true, passwordHash: true, status: true, role: true },
    });
    if (!user) {
      return createErrorResponse(401, "Invalid credentials", {
        code: "invalid_credentials",
        details: {
          formErrors: [
            "We could not match that email and password. Try again or reset your password.",
          ],
        },
      });
    }

    const ok = await compare(password, user.passwordHash);
    if (!ok) {
      return createErrorResponse(401, "Invalid credentials", {
        code: "invalid_credentials",
        details: {
          formErrors: [
            "We could not match that email and password. Try again or reset your password.",
          ],
        },
      });
    }

    if (user.status !== "active") {
      return createErrorResponse(403, "Account inactive", {
        code: "account_inactive",
        details: {
          formErrors: [
            "Your JobPilot access has been revoked. Contact support if you believe this is a mistake.",
          ],
        },
      });
    }

    // 🔎 check if profile exists
    const profile = await db.userProfile.findUnique({
      where: { userId: user.id },
    });

    const { cookieName, cookieValue, ttl } = await createSessionValue(user.id);

    const res = NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role, status: user.status },
      redirect: profile ? "/dashboard" : "/profile", // decides where to send user
    });

    res.cookies.set({
      name: cookieName,
      value: cookieValue,
      httpOnly: true,
      secure: process.env.COOKIE_SECURE === "true",
      sameSite: "lax",
      path: "/",
      maxAge: ttl,
    });
    return res;
  } catch (e: any) {
    console.error("LOGIN_ERROR:", e);
    return createErrorResponse(500, "Unexpected error", {
      code: "server_error",
      details: { message: String(e?.message ?? e) },
    });
  }
}
