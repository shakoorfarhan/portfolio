/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FaChartLine, FaUserShield, FaUsers, FaUserTimes } from "react-icons/fa";
import styles from "../styles/Admin.module.css";
import { trackPageView } from "@/lib/analytics-client";

type TimeSeriesPoint = { date: string; count: number };

type OverviewResponse = {
  range: { from: string; to: string; days: number };
  totals: { users: number; activeUsers: number; revokedUsers: number; newUsers: number };
  signups: { daily: TimeSeriesPoint[] };
  traffic: {
    total: number;
    daily: TimeSeriesPoint[];
    selectedPath: string | null;
    byRouteGroup: Array<{ routeGroup: string; total: number }>;
    topPaths: Array<{ path: string; total: number }>;
  };
  recentUsers: Array<{
    id: string;
    email: string;
    name: string | null;
    role: "user" | "admin";
    status: "active" | "revoked";
    createdAt: string;
  }>;
  filters: {
    paths: Array<{ value: string; label: string; total: number }>;
  };
};

type UserListResponse = {
  total: number;
  page: number;
  pageSize: number;
  users: Array<{
    id: string;
    email: string;
    name: string | null;
    role: "user" | "admin";
    status: "active" | "revoked";
    createdAt: string;
    updatedAt: string;
    applicationsCount: number;
    resumesCount: number;
    profile: {
      location: string | null;
      headline: string | null;
    } | null;
  }>;
};

type UpdateAction =
  | { action: "updateStatus"; status: "active" | "revoked" }
  | { action: "updateRole"; role: "user" | "admin" };

const RANGE_OPTIONS = [
  { value: 7, label: "Last 7 days" },
  { value: 14, label: "Last 14 days" },
  { value: 30, label: "Last 30 days" },
  { value: 60, label: "Last 60 days" },
  { value: 90, label: "Last 90 days" },
];

const STATUS_FILTERS = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active only" },
  { value: "revoked", label: "Revoked" },
];

const formatter = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
const bigFormatter = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });

function formatDate(key: string) {
  const date = new Date(`${key}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return key;
  return formatter.format(date);
}

function formatNumber(value: number | undefined) {
  if (value === undefined) return "0";
  return bigFormatter.format(value);
}

function computeMax(series: TimeSeriesPoint[]) {
  return series.reduce((acc, point) => (point.count > acc ? point.count : acc), 0);
}

  function Chart({ title, series, accent = "primary" }: { title: string; series: TimeSeriesPoint[]; accent?: "primary" | "secondary" }) {
    const max = Math.max(computeMax(series), 1);
    const total = series.length;
    const tickInterval = total > 12 ? Math.ceil(total / 8) : 1;

    return (
      <div className={styles.chartBlock}>
        <header className={styles.chartHeader}>
          <h3>{title}</h3>
        </header>
        <div className={styles.chartBody}>
          <div className={styles.chartBars}>
            {series.map((point, index) => {
              const height = Math.max((point.count / max) * 100, 6);
              const showLabel = index === 0 || index === total - 1 || index % tickInterval === 0;
              return (
                <div className={styles.chartBar} key={point.date} aria-label={`${point.count} on ${point.date}`}>
                  <div className={`${styles.chartBarValue} ${accent === "secondary" ? styles.chartBarSecondary : ""}`} style={{ height: `${height}%` }} />
                  <span className={styles.chartBarLabel}>{showLabel ? formatDate(point.date) : ""}</span>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [rangeDays, setRangeDays] = useState<number>(14);
  const [pathFilter, setPathFilter] = useState<string>("all");
  const [overviewReloadToken, setOverviewReloadToken] = useState(0);

  const [userList, setUserList] = useState<UserListResponse | null>(null);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [userReloadToken, setUserReloadToken] = useState(0);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const params = new URLSearchParams({ days: String(rangeDays) });
      if (pathFilter !== "all") {
        params.set("path", pathFilter);
      }
      const res = await fetch(`/api/admin/overview?${params.toString()}`, { cache: "no-store" });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.error || "Unable to load dashboard metrics");
      }
      const data: OverviewResponse = await res.json();
      setOverview(data);
    } catch (err: any) {
      setOverviewError(err?.message ?? "Failed to load metrics");
      setOverview(null);
    } finally {
      setOverviewLoading(false);
    }
  }, [pathFilter, rangeDays, overviewReloadToken]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    trackPageView(window.location.pathname || "/admin", { pageType: "admin" });
  }, []);

  useEffect(() => {
    if (!overview) return;
    const available = overview.filters.paths.map((filter) => filter.value);
    if (!available.includes(pathFilter)) {
      setPathFilter("all");
    }
  }, [overview]);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "20",
      });
      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }
      if (searchQuery) {
        params.set("search", searchQuery);
      }

      const res = await fetch(`/api/admin/users?${params.toString()}`, { cache: "no-store" });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.error || "Unable to load users");
      }
      const data: UserListResponse = await res.json();
      setUserList(data);
    } catch (err: any) {
      setUsersError(err?.message ?? "Failed to load users");
      setUserList(null);
    } finally {
      setUsersLoading(false);
    }
  }, [page, statusFilter, searchQuery, userReloadToken]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    const refresh = async () => {
      await Promise.allSettled([loadOverview(), loadUsers()]);
    };

    const timer = window.setInterval(refresh, 60_000);
    return () => window.clearInterval(timer);
  }, [loadOverview, loadUsers]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput.trim());
    }, 400);
    return () => window.clearTimeout(handle);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter]);

  const handleUserUpdate = useCallback(
    async (userId: string, update: UpdateAction) => {
      setPendingUserId(userId);
      try {
        const res = await fetch("/api/admin/users", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ userId, ...update }),
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload?.error || "Update failed");
        }
        const payload = await res.json();
        const updated = payload.user;
        setUserList((prev) =>
          prev
            ? {
                ...prev,
                users: prev.users.map((user) =>
                  user.id === userId
                    ? {
                        ...user,
                        role: updated.role,
                        status: updated.status,
                        updatedAt: updated.updatedAt,
                      }
                    : user,
                ),
              }
            : prev,
        );
        setOverviewReloadToken((token) => token + 1);
        setUserReloadToken((token) => token + 1);
      } catch (err: any) {
        alert(err?.message ?? "Failed to update user");
      } finally {
        setPendingUserId(null);
      }
    },
    [],
  );

  const totalPages = useMemo(() => {
    if (!userList) return 1;
    return Math.max(Math.ceil(userList.total / userList.pageSize), 1);
  }, [userList]);

  const trafficHeadline = useMemo(() => {
    if (!overview) return "Total page views";
    if (overview.traffic.selectedPath) {
      return `Views for ${overview.traffic.selectedPath}`;
    }
    return "All tracked traffic";
  }, [overview]);

  const hasSignupData = useMemo(() => {
    if (!overview) return false;
    return overview.signups.daily.some((point) => point.count > 0);
  }, [overview]);

  const hasTrafficData = useMemo(() => {
    if (!overview) return false;
    return overview.traffic.daily.some((point) => point.count > 0);
  }, [overview]);

  return (
    <div className={styles.adminShell}>
      <header className={styles.adminHeader}>
        <div>
          <span className={styles.adminBadge}>JobPilot Control Center</span>
          <h1>Admin dashboard</h1>
          <p>Monitor sign-ups, track traffic hotspots, and manage user access from a single view.</p>
        </div>
        <div className={styles.headerFilters}>
          <label className={styles.selectField}>
            <span>Time range</span>
            <select value={rangeDays} onChange={(event) => setRangeDays(Number(event.target.value))}>
              {RANGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.selectField}>
            <span>Page filter</span>
            <select value={pathFilter} onChange={(event) => setPathFilter(event.target.value)}>
              {overview?.filters.paths.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label} ({filter.total})
                </option>
              )) || <option value="all">Loading paths...</option>}
            </select>
          </label>
        </div>
      </header>

      <section className={styles.metricsGrid}>
        <article className={styles.metricCard}>
          <div className={styles.metricIcon}>
            <FaUsers />
          </div>
          <div>
            <span className={styles.metricLabel}>Total users</span>
            <strong className={styles.metricValue}>
              {overviewLoading ? "…" : formatNumber(overview?.totals.users)}
            </strong>
          </div>
        </article>
        <article className={styles.metricCard}>
          <div className={styles.metricIcon}>
            <FaUserShield />
          </div>
          <div>
            <span className={styles.metricLabel}>Active</span>
            <strong className={styles.metricValue}>
              {overviewLoading ? "…" : formatNumber(overview?.totals.activeUsers)}
            </strong>
          </div>
        </article>
        <article className={styles.metricCard}>
          <div className={styles.metricIconWarning}>
            <FaUserTimes />
          </div>
          <div>
            <span className={styles.metricLabel}>Revoked</span>
            <strong className={styles.metricValue}>
              {overviewLoading ? "…" : formatNumber(overview?.totals.revokedUsers)}
            </strong>
          </div>
        </article>
        <article className={styles.metricCard}>
          <div className={styles.metricIconSecondary}>
            <FaChartLine />
          </div>
          <div>
            <span className={styles.metricLabel}>New this period</span>
            <strong className={styles.metricValue}>
              {overviewLoading ? "…" : formatNumber(overview?.totals.newUsers)}
            </strong>
          </div>
        </article>
      </section>

      {overviewError && (
        <div className={styles.errorBanner}>
          <strong>Metrics unavailable.</strong> {overviewError}
        </div>
      )}

      <section className={styles.analyticsGrid}>
        <div className={styles.chartCard}>
          {overviewLoading || !overview ? (
            <div className={styles.loadingState}>Loading signup trend…</div>
          ) : hasSignupData ? (
            <Chart title="Daily sign-ups" series={overview.signups.daily} />
          ) : (
            <div className={styles.emptyState}>No sign-ups recorded in this window yet.</div>
          )}
        </div>
        <div className={styles.chartCard}>
          {overviewLoading || !overview ? (
            <div className={styles.loadingState}>Loading traffic trend…</div>
          ) : hasTrafficData ? (
            <Chart title={trafficHeadline} series={overview.traffic.daily} accent="secondary" />
          ) : (
            <div className={styles.emptyState}>No page views captured for the current filters.</div>
          )}
        </div>
      </section>

      {overview && (
        <section className={styles.trafficBreakdown}>
          <div className={styles.breakdownCard}>
            <h3>Top routes</h3>
            <ul>
              {overview.traffic.byRouteGroup.map((entry) => (
                <li key={entry.routeGroup}>
                  <span>{entry.routeGroup}</span>
                  <strong>{formatNumber(entry.total)}</strong>
                </li>
              ))}
            </ul>
          </div>
          <div className={styles.breakdownCard}>
            <h3>Leading paths</h3>
            <ul>
              {overview.traffic.topPaths.map((entry) => (
                <li key={entry.path}>
                  <span>{entry.path}</span>
                  <strong>{formatNumber(entry.total)}</strong>
                </li>
              ))}
              {overview.traffic.topPaths.length === 0 && <li>No traffic recorded for the selected period.</li>}
            </ul>
          </div>
          <div className={styles.breakdownCard}>
            <h3>Newest users</h3>
            <ul>
              {overview.recentUsers.map((user) => (
                <li key={user.id}>
                  <span>
                    {user.name || "No name"} <small>({user.email})</small>
                  </span>
                  <strong className={user.status === "active" ? styles.statusActive : styles.statusRevoked}>
                    {user.role === "admin" ? "Admin • " : ""}
                    {user.status}
                  </strong>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className={styles.usersPanel}>
        <header className={styles.usersHeader}>
          <div>
            <h2>User access</h2>
            <p>Review roles, revoke access, or reactivate accounts in real time.</p>
          </div>
          <div className={styles.usersFilters}>
            <label className={styles.selectField}>
              <span>Status</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                {STATUS_FILTERS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.searchField}>
              <span>Search</span>
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Filter by name or email…"
              />
            </label>
          </div>
        </header>

        {usersError && <div className={styles.errorBanner}>{usersError}</div>}

        <div className={styles.usersTableWrapper}>
          {usersLoading ? (
            <div className={styles.loadingState}>Loading users…</div>
          ) : userList && userList.users.length > 0 ? (
            <table className={styles.usersTable}>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Activity</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {userList.users.map((user) => {
                  const isPending = pendingUserId === user.id;
                  return (
                    <tr key={user.id}>
                      <td>
                        <div className={styles.userCell}>
                          <strong>{user.name || "No name yet"}</strong>
                          <span>{user.email}</span>
                          <small>
                            {user.profile?.headline ? `${user.profile.headline} • ` : ""}
                            {user.profile?.location || "Location unknown"}
                          </small>
                        </div>
                      </td>
                      <td>
                        <select
                          value={user.role}
                          disabled={isPending}
                          onChange={(event) =>
                            handleUserUpdate(user.id, { action: "updateRole", role: event.target.value as "user" | "admin" })
                          }
                        >
                          <option value="user">User</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td>
                        <select
                          value={user.status}
                          disabled={isPending}
                          onChange={(event) =>
                            handleUserUpdate(user.id, {
                              action: "updateStatus",
                              status: event.target.value as "active" | "revoked",
                            })
                          }
                        >
                          <option value="active">Active</option>
                          <option value="revoked">Revoked</option>
                        </select>
                      </td>
                      <td>
                        <div className={styles.activityCell}>
                          <span>{formatNumber(user.applicationsCount)} applications</span>
                          <span>{formatNumber(user.resumesCount)} resumes</span>
                        </div>
                      </td>
                      <td>
                        {isPending ? (
                          <span className={styles.pendingBadge}>Saving…</span>
                        ) : user.status === "revoked" ? (
                          <button
                            type="button"
                            className={styles.actionButtonPrimary}
                            onClick={() => handleUserUpdate(user.id, { action: "updateStatus", status: "active" })}
                          >
                            Restore access
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={styles.actionButtonDanger}
                            onClick={() => handleUserUpdate(user.id, { action: "updateStatus", status: "revoked" })}
                          >
                            Revoke access
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className={styles.emptyState}>No users found for the current filters.</div>
          )}
        </div>

        <footer className={styles.pagination}>
          <button type="button" onClick={() => setPage((prev) => Math.max(prev - 1, 1))} disabled={page <= 1 || usersLoading}>
            Previous
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
            disabled={page >= totalPages || usersLoading}
          >
            Next
          </button>
        </footer>
      </section>
    </div>
  );
}
