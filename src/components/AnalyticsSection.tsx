"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "../styles/Auth.module.css";

type Props = {
  skills: string[];
  regions: string[];
};

type RegionInsight = {
  label: string;
  query: string;
};

type SkillInsight = {
  skill: string;
  regions: {
    label: string;
    total: number;
  }[];
};

const MAX_SKILLS = 6;
const MAX_REGIONS = 7;
const PAGE_SIZE = 4;

const REGION_ALIASES: Record<string, string> = {
  usa: "United States",
  "u.s.a": "United States",
  "united states": "United States",
  uae: "United Arab Emirates",
  "u.a.e": "United Arab Emirates",
  ksa: "Saudi Arabia",
  saudi: "Saudi Arabia",
  "saudi arabia": "Saudi Arabia",
  uk: "United Kingdom",
  "u.k": "United Kingdom",
  "united kingdom": "United Kingdom",
  fr: "France",
  france: "France",
  es: "Spain",
  spain: "Spain",
  india: "India",
  brazil: "Brazil",
};

const DEFAULT_REGIONS: RegionInsight[] = [
  { label: "Pakistan", query: "Pakistan" },
  { label: "Germany", query: "Germany" },
  { label: "Canada", query: "Canada" },
  { label: "United States", query: "United States" },
  { label: "United Arab Emirates", query: "United Arab Emirates" },
  { label: "Saudi Arabia", query: "Saudi Arabia" },
  { label: "United Kingdom", query: "United Kingdom" },
  { label: "Singapore", query: "Singapore" },
  { label: "Australia", query: "Australia" },
  { label: "Netherlands", query: "Netherlands" },
  { label: "France", query: "France" },
  { label: "Spain", query: "Spain" },
  { label: "India", query: "India" },
  { label: "Brazil", query: "Brazil" },
];

const normalizeRegionLabel = (value: string) => {
  const key = value.toLowerCase().replace(/\./g, "").trim();
  const alias = REGION_ALIASES[key];
  if (alias) return alias;
  return value
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
};

const sanitizeForId = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "metric";

export default function AnalyticsSection({ skills, regions }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [insights, setInsights] = useState<SkillInsight[]>([]);
  const [page, setPage] = useState(0);

  const normalizedSkills = useMemo(() => {
    const uniqueSkills = Array.from(
      new Set(skills.map((skill) => skill.trim()).filter(Boolean))
    );
    return uniqueSkills.slice(0, MAX_SKILLS);
  }, [skills]);

  const normalizedRegions = useMemo<RegionInsight[]>(() => {
    const regionMap = new Map<string, RegionInsight>();

    DEFAULT_REGIONS.forEach((region) => {
      regionMap.set(region.label.toLowerCase(), region);
    });

    regions
      .map((region) => normalizeRegionLabel(region))
      .filter(Boolean)
      .forEach((label) => {
        const key = label.toLowerCase();
        if (!regionMap.has(key)) {
          regionMap.set(key, { label, query: label });
        }
      });

    return Array.from(regionMap.values()).slice(0, MAX_REGIONS);
  }, [regions]);

  useEffect(() => {
    if (normalizedSkills.length === 0 || normalizedRegions.length === 0) {
      setInsights([]);
      return;
    }

    const controller = new AbortController();

    async function fetchInsights() {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch("/api/analytics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            skills: normalizedSkills,
            regions: normalizedRegions,
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error("Analytics request failed");
        }

        const payload = await res.json();
        if (!controller.signal.aborted) {
          const result = Array.isArray(payload?.insights) ? payload.insights : [];
          setInsights(result);
        }
      } catch (err: any) {
        if (err?.name === "AbortError") {
          return;
        }
        console.error("Analytics fetch failed:", err);
        setError("We couldn't load market demand right now.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchInsights();

    return () => {
      controller.abort();
    };
  }, [normalizedRegions, normalizedSkills]);

  useEffect(() => {
    setPage(0);
  }, [normalizedSkills, normalizedRegions]);

  useEffect(() => {
    const maxPage = Math.max(Math.ceil(insights.length / PAGE_SIZE) - 1, 0);
    setPage((prev) => Math.min(prev, maxPage));
  }, [insights]);

  if (normalizedSkills.length === 0) {
    return (
      <div className={styles.analyticsEmptyState}>
        <p>Add at least one skill to see regional demand insights.</p>
      </div>
    );
  }

  if (normalizedRegions.length === 0) {
    return (
      <div className={styles.analyticsEmptyState}>
        <p>Add a location to your profile or track a job to unlock analytics.</p>
      </div>
    );
  }

  const hasInsights = insights.length > 0;
  const totalPages = Math.max(Math.ceil(insights.length / PAGE_SIZE), 1);
  const currentPage = Math.min(page, totalPages - 1);
  const visibleInsights = insights.slice(
    currentPage * PAGE_SIZE,
    currentPage * PAGE_SIZE + PAGE_SIZE,
  );
  const showPagination = totalPages > 1;

  return (
    <div className={styles.analyticsContainer}>
      <div className={styles.analyticsHeader}>
        <h2 className={styles.dashboardSectionTitle}>Skill Demand Analytics</h2>
        <p className={styles.dashboardSectionDescription}>
          Real-time job openings across your preferred regions so you know where each skill is in demand.
        </p>
      </div>

      {error && <div className={styles.analyticsError}>{error}</div>}

      {loading && !hasInsights ? (
        <div className={styles.analyticsLoading}>Gathering market data…</div>
      ) : (
        <div className={styles.analyticsGrid}>
          {visibleInsights.map(({ skill, regions: regionInsights }) => {
            const sortedRegions = [...regionInsights].sort((a, b) => b.total - a.total);
            const peak = Math.max(...sortedRegions.map((r) => r.total), 1);
            const totals = sortedRegions.map((r) => r.total);
            const slug = sanitizeForId(skill);
            const gradientId = `analytics-gradient-${slug}`;
            const lineGradientId = `analytics-line-${slug}`;
            const sparkPoints = sortedRegions.map((region, index) => {
              const ratio = sortedRegions.length === 1 ? 0.5 : index / (sortedRegions.length - 1);
              const x = ratio * 100;
              const y = 100 - (region.total / (peak || 1)) * 100;
              return { x, y };
            });
            const areaPath = [
              "M 0 100",
              ...sparkPoints.map((point) => `L ${point.x} ${point.y}`),
              "L 100 100",
              "Z",
            ].join(" ");
            const linePoints = sparkPoints.map((point) => `${point.x},${point.y}`).join(" ");
            const topRegion = sortedRegions[0];
            const aggregateTotal = totals.reduce((sum, total) => sum + total, 0);
            const averageDemand = sortedRegions.length > 0 ? aggregateTotal / sortedRegions.length : 0;
            const momentumPercent = topRegion && averageDemand > 0
              ? Math.round(((topRegion.total - averageDemand) / averageDemand) * 100)
              : 0;
            const positiveMomentum = momentumPercent >= 0;

            return (
              <div key={skill} className={styles.analyticsSkillCard}>
                <div className={styles.analyticsSkillHeader}>
                  <span className={styles.analyticsSkillName}>{skill}</span>
                  <div className={styles.analyticsTrendSummary}>
                    {topRegion ? (
                      <>
                        <span className={styles.analyticsTrendPrimary}>{topRegion.label}</span>
                        <span className={styles.analyticsTrendSecondary}>
                          {topRegion.total.toLocaleString()} roles
                        </span>
                        <span
                          className={`${styles.analyticsTrendDelta} ${
                            positiveMomentum ? styles.analyticsTrendUp : styles.analyticsTrendDown
                          }`}
                        >
                          {positiveMomentum ? "▲" : "▼"} {Math.abs(momentumPercent)}%
                        </span>
                      </>
                    ) : (
                      <span className={styles.analyticsTrendSecondary}>No openings</span>
                    )}
                  </div>
                </div>

                <div className={styles.analyticsTrendline}>
                  <svg className={styles.analyticsSparkline} viewBox="0 0 100 100" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="rgba(37, 99, 235, 0.42)" />
                        <stop offset="100%" stopColor="rgba(124, 58, 237, 0.05)" />
                      </linearGradient>
                      <linearGradient id={lineGradientId} x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#2563eb" />
                        <stop offset="100%" stopColor="#7c3aed" />
                      </linearGradient>
                    </defs>
                    <path d={areaPath} className={styles.analyticsSparklineFill} fill={`url(#${gradientId})`} />
                    <polyline
                      className={styles.analyticsSparklineLine}
                      points={linePoints}
                      stroke={`url(#${lineGradientId})`}
                      fill="none"
                    />
                  </svg>
                  <div className={styles.analyticsAggregateTotal}>
                    <span>Total demand</span>
                    <strong>{aggregateTotal.toLocaleString()}</strong>
                  </div>
                </div>

                <div className={styles.analyticsLeaderboard}>
                  {sortedRegions.map(({ label, total }, index) => {
                    const width = Math.max((total / (peak || 1)) * 100, 6);
                    return (
                      <div key={label} className={styles.analyticsLeaderboardRow}>
                        <span className={styles.analyticsRankChip}>#{index + 1}</span>
                        <span className={styles.analyticsRegionLabel}>{label}</span>
                        <div className={styles.analyticsBarTrack}>
                          <div
                            className={styles.analyticsBarFill}
                            style={{ width: `${width}%` }}
                          />
                        </div>
                        <span className={styles.analyticsRegionTotal}>{total.toLocaleString()}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && hasInsights && showPagination && (
        <div className={styles.analyticsPagination}>
          <button
            type="button"
            onClick={() => setPage((prev) => Math.max(prev - 1, 0))}
            disabled={currentPage === 0}
          >
            Previous
          </button>
          <span className={styles.analyticsPaginationStatus}>
            Page {currentPage + 1} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((prev) => Math.min(prev + 1, totalPages - 1))}
            disabled={currentPage >= totalPages - 1}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
