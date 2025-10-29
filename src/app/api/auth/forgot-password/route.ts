import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { randomBytes } from "crypto";
import { sendEmail } from "@/lib/email";
import { createErrorResponse, parseRequestBody } from "@/lib/api-response";

const forgotSchema = z.object({
  email: z.string().email("Please provide a valid email address"),
});

export async function POST(req: Request) {
  try {
    const parsed = await parseRequestBody(req, forgotSchema);
    if (!parsed.success) return parsed.response;

    const { email } = parsed.data;
    const user = await db.user.findUnique({ where: { email } });

    if (!user) {
      return NextResponse.json(
        {
          message:
            "If that email exists, a password reset link has been sent.",
        },
        { status: 200 }
      );
    }

    const token = randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 1000 * 60 * 60); // 1 hour

    await db.passwordResetToken.create({
      data: { userId: user.id, token, expiresAt: expires },
    });

    const resetUrl = `${process.env.APP_URL}/reset-password?token=${token}`;

    try {
      await sendEmail(
        user.email,
        "Reset your password",
        `Hello ${user.name || "there"},\n\nYou requested a password reset.\nClick below to reset your password:\n${resetUrl}\n\nIf you didn’t request this, you can ignore this email.`
      );
    } catch (err) {
      console.error("FORGOT_PASSWORD_EMAIL_ERROR:", err);
    }

    return NextResponse.json(
      {
        message:
          "If that email exists, a password reset link has been sent.",
      },
      { status: 200 }
    );
  } catch (err: any) {
    console.error("FORGOT_PASSWORD_ERROR:", err);
    return createErrorResponse(500, "Failed to start password reset", {
      code: "server_error",
      details: { message: String(err?.message ?? err) },
    });
  }
}
