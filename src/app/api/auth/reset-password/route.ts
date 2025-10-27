import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { hash } from "bcryptjs";
import { createErrorResponse, parseRequestBody } from "@/lib/api-response";

const resetSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .max(72, "Password must be less than 72 characters"),
});

export async function POST(req: Request) {
  try {
    const parsed = await parseRequestBody(req, resetSchema);
    if (!parsed.success) return parsed.response;

    const { token, password } = parsed.data;

    const resetToken = await db.passwordResetToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!resetToken || resetToken.expiresAt < new Date()) {
      return createErrorResponse(400, "Invalid or expired token", {
        code: "invalid_token",
        details: {
          formErrors: [
            "This reset link is no longer valid. Request a new password reset to continue.",
          ],
        },
      });
    }

    const hashed = await hash(password, 10);

    await db.user.update({
      where: { id: resetToken.userId },
      data: { passwordHash: hashed },
    });

    await db.passwordResetToken.delete({ where: { id: resetToken.id } });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("RESET_PASSWORD_ERROR:", err);
    return createErrorResponse(500, "Failed to reset password", {
      code: "server_error",
      details: { message: String(err?.message ?? err) },
    });
  }
}
