import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdminUser } from "@/lib/authz";
import { invalidateUserSnapshots } from "@/lib/cache";

const statusEnum = z.enum(["active", "revoked"]);
const roleEnum = z.enum(["user", "admin"]);

function clampPage(value: number) {
  if (Number.isNaN(value) || value < 1) return 1;
  return value;
}

function clampPageSize(value: number) {
  if (Number.isNaN(value)) return 20;
  return Math.min(Math.max(value, 5), 50);
}

export async function GET(req: Request) {
  const adminSnapshot = await requireAdminUser();
  if (!adminSnapshot) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(req.url);
  const page = clampPage(Number(url.searchParams.get("page") ?? 1));
  const pageSize = clampPageSize(Number(url.searchParams.get("pageSize") ?? 20));
  const statusFilter = url.searchParams.get("status");
  const search = url.searchParams.get("search")?.trim();

  const where: any = {};
  if (statusFilter && statusEnum.options.includes(statusFilter as any)) {
    where.status = statusFilter;
  }

  if (search) {
    where.OR = [
      { email: { contains: search, mode: "insensitive" } },
      { name: { contains: search, mode: "insensitive" } },
    ];
  }

  const [users, total] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        profile: {
          select: {
            location: true,
            headline: true,
          },
        },
        Application: {
          select: { id: true },
        },
        resumes: {
          select: { id: true },
        },
      },
    }),
    db.user.count({ where }),
  ]);

  const hydrated = users.map(({ Application, resumes, ...rest }) => ({
    ...rest,
    applicationsCount: Application.length,
    resumesCount: resumes.length,
  }));

  return NextResponse.json({
    page,
    pageSize,
    total,
    users: hydrated,
  });
}

const updateSchema = z.object({
  userId: z.string().cuid(),
  action: z.enum(["updateStatus", "updateRole"]),
  status: statusEnum.optional(),
  role: roleEnum.optional(),
});

export async function PATCH(req: Request) {
  const adminSnapshot = await requireAdminUser();
  if (!adminSnapshot) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const payload = await req.json().catch(() => ({}));
  const parsed = updateSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { userId, action, status, role } = parsed.data;

  if (action === "updateStatus") {
    if (!status) {
      return NextResponse.json(
        { error: "Status value required" },
        { status: 400 },
      );
    }
    if (userId === adminSnapshot.user.id && status !== "active") {
      return NextResponse.json(
        { error: "You cannot revoke your own access" },
        { status: 400 },
      );
    }

    const updated = await db.user.update({
      where: { id: userId },
      data: { status },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (status === "revoked") {
      await Promise.allSettled([
        db.apiToken.deleteMany({ where: { userId } }),
        invalidateUserSnapshots(userId),
      ]);
    } else {
      await invalidateUserSnapshots(userId);
    }

    return NextResponse.json({ user: updated });
  }

  if (action === "updateRole") {
    if (!role) {
      return NextResponse.json(
        { error: "Role value required" },
        { status: 400 },
      );
    }

    if (userId === adminSnapshot.user.id && role !== "admin") {
      return NextResponse.json(
        { error: "You cannot remove your own admin role" },
        { status: 400 },
      );
    }

    const updated = await db.user.update({
      where: { id: userId },
      data: { role },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await invalidateUserSnapshots(userId);
    return NextResponse.json({ user: updated });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
