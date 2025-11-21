// src/app/api/auth/register/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { hash } from "bcryptjs";
import { db } from "@/lib/db";
import { createSessionValue } from "@/lib/session";
import { createErrorResponse, parseRequestBody } from "@/lib/api-response";
import { enforceRateLimit, getClientIp } from "@/lib/rateLimiter";
import { sendEmail } from "@/lib/email";
import { renderWelcomeEmail } from "@/lib/emailTemplates";

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 chars")
    .max(60, "Name must be 60 characters or less")
    .refine((value) => !/[<>]/.test(value), {
      message: "Name cannot include angle brackets",
    }),
  email: z
    .string()
    .trim()
    .max(254, "Email is too long")
    .email("Valid email required")
    .transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(8, "Password must be at least 8 chars")
    .max(64, "Password must be 64 characters or less")
    .refine((value) => !/\s/.test(value), {
      message: "Password cannot contain spaces",
    }),
  turnstileToken: z.string().optional(),
});

async function verifyTurnstile(token: string, remoteIp?: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return true;
  }

  if (!token) {
    return false;
  }

  const params = new URLSearchParams();
  params.append("secret", secret);
  params.append("response", token);
  if (remoteIp && remoteIp !== "unknown") {
    params.append("remoteip", remoteIp);
  }

  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: params,
  });

  if (!res.ok) {
    console.error("TURNSTILE_VERIFY_HTTP_ERROR", res.status, await res.text());
    return false;
  }

  const data = await res.json().catch(() => null);
  return Boolean(data?.success);
}

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req);
    const rate = await enforceRateLimit(`auth:register:${clientIp}`, {
      limit: 5,
      window: 3600,
    });
    if (!rate.success) {
      const response = createErrorResponse(429, "Too many registrations from this IP. Please try again later.", {
        code: "too_many_requests",
        details: { retryAfter: rate.retryAfter },
      });
      response.headers.set("Retry-After", String(rate.retryAfter));
      return response;
    }

    const result = await parseRequestBody(req, registerSchema);
    if (!result.success) return result.response;

    const { name, email, password, turnstileToken } = result.data;

    const normalizedName = name.replace(/\s+/g, " ").trim();
    const normalizedEmail = email.toLowerCase();

    const shouldVerify = Boolean(process.env.TURNSTILE_SECRET_KEY);
    if (shouldVerify) {
      const valid = await verifyTurnstile(turnstileToken || "", clientIp);
      if (!valid) {
        return createErrorResponse(400, "Verification failed. Please try again.", {
          code: "invalid_captcha",
          details: {
            fieldErrors: {
              turnstile: ["Human verification failed. Please reload and try again."],
            },
          },
        });
      }
    }

    // Check existing user
    const exists = await db.user.findUnique({ where: { email: normalizedEmail }, select: { id: true } });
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
      data: {
        name: normalizedName,
        email: normalizedEmail,
        passwordHash,
        role: "user",
        status: "active",
      },
      select: { id: true, email: true, name: true, role: true, status: true },
    });

    const appUrlBase = process.env.APP_URL && process.env.APP_URL.trim().length > 0
      ? process.env.APP_URL.trim().replace(/\/$/, "")
      : undefined;
    try {
      await sendEmail(
        user.email,
        "Welcome to JobPilot!",
        renderWelcomeEmail({
          name: user.name,
          dashboardUrl: appUrlBase ? `${appUrlBase}/dashboard` : undefined,
        })
      );
    } catch (emailErr) {
      console.error("REGISTER_WELCOME_EMAIL_ERROR:", emailErr);
    }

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
