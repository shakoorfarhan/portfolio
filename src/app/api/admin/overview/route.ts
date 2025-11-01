import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminUser } from "@/lib/authz";

function clampDays(value: number) {
  if (Number.isNaN(value)) return 14;
  return Math.min(Math.max(value, 7), 90);
}

function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

function getDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function buildDateBuckets(days: number, end: Date) {
  const buckets: string[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const cursor = new Date(end);
    cursor.setDate(end.getDate() - i);
    buckets.push(getDateKey(cursor));
  }
  return buckets;
}

type TimeSeriesPoint = { date: string; count: number };

function toSeries(buckets: string[], counts: Map<string, number>): TimeSeriesPoint[] {
  return buckets.map((date) => ({
    date,
    count: counts.get(date) ?? 0,
  }));
}

export async function GET(req: Request) {
  const adminSnapshot = await requireAdminUser();
  if (!adminSnapshot) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(req.url);
  const days = clampDays(Number(url.searchParams.get("days") ?? 14));
  const requestedPath = url.searchParams.get("path")?.trim() || "all";

  const today = endOfDay(new Date());
  const windowStart = startOfDay(new Date(today));
  windowStart.setDate(windowStart.getDate() - (days - 1));

  const buckets = buildDateBuckets(days, today);

  const [signupRecords, totalUsers, revokedUsers, recentUsers, analyticsEvents] = await Promise.all([
    db.user.findMany({
      where: { createdAt: { gte: windowStart } },
      select: { createdAt: true },
    }),
    db.user.count(),
    db.user.count({ where: { status: "revoked" } }),
    db.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, email: true, name: true, role: true, status: true, createdAt: true },
    }),
    db.analyticsEvent.findMany({
      where: { createdAt: { gte: windowStart } },
      orderBy: { createdAt: "asc" },
      take: 6000,
      select: { path: true, routeGroup: true, createdAt: true },
    }),
  ]);

  const signupCountMap = new Map<string, number>();
  for (const entry of signupRecords) {
    const date = getDateKey(entry.createdAt);
    signupCountMap.set(date, (signupCountMap.get(date) ?? 0) + 1);
  }
  const signupSeries = toSeries(buckets, signupCountMap);
  const newUsers = signupSeries.reduce((acc, point) => acc + point.count, 0);

  const routeGroupTotals = new Map<string, number>();
  const pathTotals = new Map<string, number>();
  const pathDailyCounts = new Map<string, Map<string, number>>();

  for (const event of analyticsEvents) {
    const date = getDateKey(event.createdAt);
    const group = event.routeGroup || "app";
    const path = event.path;

    routeGroupTotals.set(group, (routeGroupTotals.get(group) ?? 0) + 1);
    pathTotals.set(path, (pathTotals.get(path) ?? 0) + 1);

    if (!pathDailyCounts.has(path)) {
      pathDailyCounts.set(path, new Map());
    }
    const nested = pathDailyCounts.get(path)!;
    nested.set(date, (nested.get(date) ?? 0) + 1);
  }

  const overallCounts = new Map<string, number>();
  for (const counts of pathDailyCounts.values()) {
    for (const [date, value] of counts.entries()) {
      overallCounts.set(date, (overallCounts.get(date) ?? 0) + value);
    }
  }

  const selectedPath = requestedPath !== "all" ? requestedPath : null;
  let trafficSeries: TimeSeriesPoint[];
  if (selectedPath) {
    const selectedCounts = pathDailyCounts.get(selectedPath) ?? new Map<string, number>();
    trafficSeries = toSeries(buckets, selectedCounts);
  } else {
    trafficSeries = toSeries(buckets, overallCounts);
  }

  const totalTraffic = trafficSeries.reduce((acc, point) => acc + point.count, 0);

  const topPaths = Array.from(pathTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([path, total]) => ({ path, total }));

  const filters = [
    { value: "all", label: "All tracked pages", total: overallCounts.size ? totalTraffic : analyticsEvents.length },
    ...topPaths.map(({ path, total }) => ({
      value: path,
      label: path,
      total,
    })),
  ];

  const payload = {
    range: {
      from: windowStart.toISOString(),
      to: today.toISOString(),
      days,
    },
    totals: {
      users: totalUsers,
      activeUsers: totalUsers - revokedUsers,
      revokedUsers,
      newUsers,
    },
    signups: {
      daily: signupSeries,
    },
    traffic: {
      total: totalTraffic,
      daily: trafficSeries,
      selectedPath,
      byRouteGroup: Array.from(routeGroupTotals.entries())
        .map(([routeGroup, total]) => ({ routeGroup, total }))
        .sort((a, b) => b.total - a.total),
      topPaths,
    },
    recentUsers,
    filters: {
      paths: filters,
    },
  };

  return NextResponse.json(payload);
}
