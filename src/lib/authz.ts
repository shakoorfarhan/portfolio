import { db } from "@/lib/db";
import { deleteSession, getSession } from "@/lib/session";

type SessionSnapshot = Awaited<ReturnType<typeof getSession>>;

const userSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  status: true,
  createdAt: true,
} as const;

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
  role: "user" | "admin";
  status: "active" | "revoked";
  createdAt: Date;
};

export async function fetchSessionUser(): Promise<{ session: SessionSnapshot; user: SessionUser } | null> {
  const session = await getSession();
  if (!session?.userId) {
    return null;
  }

  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: userSelect,
  });

  if (!user) {
    await deleteSession();
    return null;
  }

  return { session, user };
}

export async function requireActiveUser(options: { dropSessionOnFailure?: boolean } = {}) {
  const snapshot = await fetchSessionUser();
  if (!snapshot) return null;

  if (snapshot.user.status !== "active") {
    if (options.dropSessionOnFailure ?? true) {
      await deleteSession();
    }
    return null;
  }

  return snapshot;
}

export async function requireAdminUser(options: { dropSessionOnFailure?: boolean } = {}) {
  const snapshot = await requireActiveUser(options);
  if (!snapshot) return null;
  if (snapshot.user.role !== "admin") {
    if (options.dropSessionOnFailure ?? false) {
      await deleteSession();
    }
    return null;
  }
  return snapshot;
}
