"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "../styles/Auth.module.css";

type ActivitySummary = {
  total: number;
  easy: number;
  external: number;
  other: number;
};

type BreakdownItem = {
  label: string;
  total: number;
};

type TimelinePoint = {
  iso: string;
  label: string;
  easy: number;
  external: number;
  other: number;
};

type RecentItem = {
  id: string;
  jobTitle: string;
  company: string;
  status: string;
  category: "easy" | "external" | "other";
  skill: string;
  region: string;
  appliedAt: string;
  source: "tracked" | "application";
};

type UserAnalyticsResponse = {
  windowHours: number;
  summary: ActivitySummary;
  totals: ActivitySummary;
  topSkills: BreakdownItem[];
  topRegions: BreakdownItem[];
  timeline: TimelinePoint[];
  recent: RecentItem[];
  generatedAt: string;
};

const DEFAULT_WINDOW = 24;

const numberFormatter = new Intl.NumberFormat();

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));
  if (!Number.isFinite(diffHours)) return "Just now";
  if (diffHours <= 0) return "Just now";
  if (diffHours === 1) return "1 hour ago";
  if (diffHours < 24) return `${diffHours} hours ago`;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function useUserAnalytics(windowHours: number) {
  const [data, setData] = useState<UserAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/analytics/user?hours=${windowHours}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error("Failed to load activity analytics");
        }
        const payload = (await res.json()) as UserAnalyticsResponse;
        if (!controller.signal.aborted) {
          setData(payload);
        }
      } catch (err: any) {
        if (controller.signal.aborted) return;
        console.error("USER_ACTIVITY_ANALYTICS_ERROR:", err);
        setError("We couldn't load your recent activity.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    load();
    return () => controller.abort();
  }, [windowHours]);

  return { data, loading, error };
}

export default function UserActivityAnalytics() {
  const { data, loading, error } = useUserAnalytics(DEFAULT_WINDOW);

  const timelineInsight = useMemo(() => {
    if (!data?.timeline || data.timeline.length === 0) {
      return { areaPath: "", points: "", max: 0 };
    }

    const totals = data.timeline.map(
      (point) => point.easy + point.external + point.other
    );
    const max = Math.max(...totals, 1);

    const coords = data.timeline.map((point, index) => {
      const ratio =
        data.timeline.length === 1 ? 0 : index / (data.timeline.length - 1);
      const total = point.easy + point.external + point.other;
      const y = 100 - (total / max) * 100;
      const x = ratio * 100;
      return { x, y };
    });

    const areaPath = [
      "M 0 100",
      ...coords.map((coord) => `L ${coord.x} ${coord.y}`),
      "L 100 100",
      "Z",
    ].join(" ");

    const points = coords.map((coord) => `${coord.x},${coord.y}`).join(" ");

    return { areaPath, points, max };
  }, [data]);

  return (
    <section className={styles.userAnalyticsContainer}>
      <div className={styles.userAnalyticsHeader}>
        <h2 className={styles.dashboardSectionTitle}>Your application signals</h2>
        <p className={styles.dashboardSectionDescription}>
          A quick pulse on the last {DEFAULT_WINDOW} hours so you can see where your effort is compounding.
        </p>
      </div>

      {error && <div className={styles.analyticsError}>{error}</div>}

      {loading && !data ? (
        <div className={styles.analyticsLoading}>Gathering your latest activity…</div>
      ) : (
        <div className={styles.userAnalyticsSummary}>
          <div className={styles.userAnalyticsMetric}>
            <span className={styles.userAnalyticsMetricLabel}>Total applied</span>
            <strong className={styles.userAnalyticsMetricValue}>
              {numberFormatter.format(data?.summary.total ?? 0)}
            </strong>
            <span className={styles.userAnalyticsMetricHint}>Past {DEFAULT_WINDOW} hours</span>
          </div>
          <div className={styles.userAnalyticsMetric}>
            <span className={styles.userAnalyticsMetricLabel}>Easy apply</span>
            <strong className={`${styles.userAnalyticsMetricValue} ${styles.metricEasy}`}>
              {numberFormatter.format(data?.summary.easy ?? 0)}
            </strong>
            <span className={styles.userAnalyticsMetricHint}>Applications powered by JobPilot</span>
          </div>
          <div className={styles.userAnalyticsMetric}>
            <span className={styles.userAnalyticsMetricLabel}>External clicks</span>
            <strong className={`${styles.userAnalyticsMetricValue} ${styles.metricExternal}`}>
              {numberFormatter.format(data?.summary.external ?? 0)}
            </strong>
            <span className={styles.userAnalyticsMetricHint}>Tracking normal apply flows</span>
          </div>
          <div className={styles.userAnalyticsMetric}>
            <span className={styles.userAnalyticsMetricLabel}>Other signals</span>
            <strong className={`${styles.userAnalyticsMetricValue} ${styles.metricOther}`}>
              {numberFormatter.format(data?.summary.other ?? 0)}
            </strong>
            <span className={styles.userAnalyticsMetricHint}>Interviews, follow ups, misc statuses</span>
          </div>
        </div>
      )}

      {data && (
        <div className={styles.userAnalyticsGrid}>
          <div className={styles.userAnalyticsCard}>
            <header className={styles.userAnalyticsCardHeader}>
              <div>
                <h3>Momentum timeline</h3>
                <p>Hourly trend combining easy apply and external clicks.</p>
              </div>
              <div className={styles.userAnalyticsLegend}>
                <span>
                  <i className={styles.legendSwatchEasy} /> Easy apply ·{" "}
                  {numberFormatter.format(data.summary.easy)}
                </span>
                <span>
                  <i className={styles.legendSwatchExternal} /> External ·{" "}
                  {numberFormatter.format(data.summary.external)}
                </span>
                <span>
                  <i className={styles.legendSwatchOther} /> Other ·{" "}
                  {numberFormatter.format(data.summary.other)}
                </span>
              </div>
            </header>
            {data.timeline.length === 0 ? (
              <div className={styles.userAnalyticsEmpty}>No tracked activity in this window.</div>
            ) : (
              <div className={styles.userAnalyticsTimeline}>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="user-activity-fill" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="rgba(37, 99, 235, 0.4)" />
                      <stop offset="100%" stopColor="rgba(37, 99, 235, 0.04)" />
                    </linearGradient>
                    <linearGradient id="user-activity-line" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#2563eb" />
                      <stop offset="100%" stopColor="#7c3aed" />
                    </linearGradient>
                  </defs>
                  <path d={timelineInsight.areaPath} fill="url(#user-activity-fill)" />
                  <polyline
                    points={timelineInsight.points}
                    fill="none"
                    stroke="url(#user-activity-line)"
                    strokeWidth={2.5}
                  />
                </svg>
                <div className={styles.userAnalyticsTimelineAxis}>
                  {data.timeline.map((point) => (
                    <span key={point.iso}>{point.label}</span>
                  ))}
                </div>
              </div>
            )}
            {data.recent.length > 0 && (
              <div className={styles.userAnalyticsRecent}>
                <h4>Latest activity</h4>
                <ul>
                  {data.recent.slice(0, 4).map((item) => (
                    <li key={`${item.source}-${item.id}`}>
                      <div className={styles.recentHeadline}>
                        <strong>{item.jobTitle}</strong>
                        <span>{item.company}</span>
                      </div>
                      <div className={styles.recentMeta}>
                        <span className={styles.recentBadge}>
                          {item.category === "external"
                            ? "External"
                            : item.category === "easy"
                            ? "Easy apply"
                            : "Other"}
                        </span>
                        <span>{item.skill}</span>
                        <span>{item.region}</span>
                        <span>{formatRelativeTime(item.appliedAt)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className={styles.userAnalyticsCard}>
            <header className={styles.userAnalyticsCardHeader}>
              <div>
                <h3>Skills showing traction</h3>
                <p>Where your recent activity clusters.</p>
              </div>
            </header>
            {data.topSkills.length === 0 ? (
              <div className={styles.userAnalyticsEmpty}>We haven&apos;t mapped skills in this window.</div>
            ) : (
              <div className={styles.userAnalyticsList}>
                {data.topSkills.slice(0, 6).map((item, index, list) => {
                  const max = list[0]?.total ?? 1;
                  const ratio = Math.max((item.total / max) * 100, 6);
                  return (
                    <div key={item.label} className={styles.userAnalyticsListRow}>
                      <span className={styles.userAnalyticsRank}>#{index + 1}</span>
                      <div className={styles.userAnalyticsListContent}>
                        <span>{item.label}</span>
                        <div className={styles.analyticsBarTrack}>
                          <div
                            className={styles.analyticsBarFill}
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                      </div>
                      <span className={styles.userAnalyticsTotal}>
                        {numberFormatter.format(item.total)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className={styles.userAnalyticsCard}>
            <header className={styles.userAnalyticsCardHeader}>
              <div>
                <h3>Regions opening doors</h3>
                <p>Cities or countries tied to your recent activity.</p>
              </div>
            </header>
            {data.topRegions.length === 0 ? (
              <div className={styles.userAnalyticsEmpty}>No matching regions yet.</div>
            ) : (
              <div className={styles.userAnalyticsList}>
                {data.topRegions.slice(0, 6).map((item, index, list) => {
                  const max = list[0]?.total ?? 1;
                  const ratio = Math.max((item.total / max) * 100, 6);
                  return (
                    <div key={item.label} className={styles.userAnalyticsListRow}>
                      <span className={styles.userAnalyticsRank}>#{index + 1}</span>
                      <div className={styles.userAnalyticsListContent}>
                        <span>{item.label}</span>
                        <div className={styles.analyticsBarTrack}>
                          <div
                            className={`${styles.analyticsBarFill} ${styles.regionBarFill}`}
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                      </div>
                      <span className={styles.userAnalyticsTotal}>
                        {numberFormatter.format(item.total)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
