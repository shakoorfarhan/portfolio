import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getSession, deleteSession } from "@/lib/session";
import { db } from "@/lib/db";

export default async function ProfileLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: { status: true },
  });

  if (!user || user.status !== "active") {
    await deleteSession();
    redirect("/login?status=inactive");
  }

  return children;
}
