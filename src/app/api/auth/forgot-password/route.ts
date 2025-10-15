import { db } from "@/lib/db";
import { randomBytes } from "crypto";
import { sendEmail } from "@/lib/email";

export async function POST(req: Request) {
  const { email } = await req.json();
  console.log("📩 Forgot password for:", email);

  const user = await db.user.findUnique({ where: { email } });
  if (!user) {
    console.log("⚠️ No user found, skipping email");
    return new Response(
      JSON.stringify({ message: "If that email exists, a password reset link has been sent." }),
      { status: 200 }
    );
  }

  // Create token
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 1000 * 60 * 60); // 1 hour

  console.log("🔐 Creating token for user:", user.id);

  await db.passwordResetToken.create({
    data: { userId: user.id, token, expiresAt: expires },
  });

  const resetUrl = `${process.env.APP_URL}/reset-password?token=${token}`;
  console.log("🔗 Reset URL:", resetUrl);

  try {
    await sendEmail(
      user.email,
      "Reset your password",
      `Hello ${user.name || "User"},\n\nYou requested a password reset.\nClick below to reset:\n${resetUrl}\n\nIf you didn’t request this, ignore this email.`
    );
    console.log("✅ Email sent to:", user.email);
  } catch (err) {
    console.error("❌ Failed to send reset email:", err);
  }

  return new Response(
    JSON.stringify({ message: "If that email exists, a password reset link has been sent." }),
    { status: 200 }
  );
}