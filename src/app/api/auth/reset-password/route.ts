import { db } from "@/lib/db";
import { hash } from "bcryptjs";

export async function POST(req: Request) {
  const { token, password } = await req.json();

  // 1. Find token in DB
  const resetToken = await db.passwordResetToken.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!resetToken || resetToken.expiresAt < new Date()) {
    return new Response(JSON.stringify({ error: "Invalid or expired token" }), {
      status: 400,
    });
  }

  // 2. Hash new password
  const hashed = await hash(password, 10);

  // 3. Update user
  await db.user.update({
    where: { id: resetToken.userId },
    data: { passwordHash: hashed },
  });

  // 4. Delete token (single-use)
  await db.passwordResetToken.delete({ where: { id: resetToken.id } });

  return new Response(JSON.stringify({ success: true }));
}