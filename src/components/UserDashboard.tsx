"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  FaArrowRight,
  FaMapMarkerAlt,
  FaRocket,
  FaBriefcase,
  FaChartLine,
  FaFileAlt,
  FaClipboardList,
  FaCheckCircle,
  FaBolt,
} from "react-icons/fa";
import type { IconType } from "react-icons";
import styles from "../styles/Auth.module.css";
import { trackPageView } from "@/lib/analytics-client";

// Import all the original portfolio sections
import Navbar from "@/components/Navbar";
import Newsfeed from "@/components/Newsfeed";
import AnalyticsSection from "./AnalyticsSection";
import SkillsSection from "./SkillsSection";
import ResumeSection from "./ResumeSection";
import DocumentsHubSection from "./DocumentsHubSection";
import UserActivityAnalytics from "./UserActivityAnalytics";
import ProjectsSection from "./ProjectsSection";
import UnifiedApplicationTracker from "./UnifiedApplicationTracker";
import RecommendationsSection from "./RecommendationsSection";
import BlogSection from "./BlogSection";
import ContactSection from "./ContactSection";
import ConnectLinksFooter from "./ConnectLinksFooter";
import GroqChatWidget from "./GroqChatWidget";

interface Project {
  id: string;
  title: string;
  description: string | null;
  link: string | null;
  thumbnail: string | null;
}

interface Blog {
  id: string;
  url: string;
}

interface Recommendation {
  id: string;
  authorName: string;
  authorTitle: string | null;
  authorImage: string | null;
  content: string;
}

interface UserProfile {
  id: string;
  avatarUrl: string | null;
  headline: string | null;
  summary: string | null;
  location: string | null;
  skills: string[];
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  projects: Project[];
  blogs: Blog[];
  recommendations: Recommendation[];
  defaultResumeId?: string | null;
  defaultResume?: Resume | null;
}

interface Application {
  id: string;
  status: string;
  appliedDate: string;
  responseDate: string | null;
  notes: string | null;
  jobPosting: {
    id: string;
    title: string;
    company: string;
    location: string;
    type: string;
  };
}

interface Wizard {
  id: string;
  jobTitle: string;
  company: string;
  status: string;
  currentStep: number;
  atsScore: number | null;
  trustScore: number | null;
  createdAt: string;
}

interface Resume {
  id: string;
  userId: string;
  title: string;
  s3Key: string;
  createdAt: string;
  updatedAt: string;
}

interface TrackedJob {
  id: string;
  jobTitle: string;
  company: string;
  jobUrl: string;
  status: string;
  createdAt: string;
}

interface DashboardMetrics {
  applicationsTracked: number;
  workflowsInMotion: number;
  skillsSynced: number;
  resumesStored: number;
}

interface DashboardMetricDisplay {
  label: string;
  value?: number;
  actionLabel?: string;
  href?: string;
  icon?: IconType;
  tone?: "primary" | "accent" | "neutral" | "muted";
  size?: "default" | "compact";
  caption?: string;
}

interface DashboardData {
  user: {
    id: string;
    email: string;
    name: string | null;
    createdAt: string;
    profile: UserProfile | null;
    resumes: Resume[];
    applications: Application[];
    wizards: Wizard[];
    trackedJobs?: TrackedJob[];
  };
  metrics?: DashboardMetrics;
}

export default function UserDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const resumeTextCacheRef = useRef<Record<string, string>>({});
  const [resumeText, setResumeText] = useState<string | null>(null);
  const copyFeedbackTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    trackPageView(window.location.pathname || "/dashboard", { pageType: "dashboard" });
    // Scroll to newsfeed on load
    setTimeout(() => {
      const newsfeedElement = document.getElementById("newsfeed");
      if (newsfeedElement) {
        newsfeedElement.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 100);
  }, []);

  useEffect(() => {
    const fetchOrCreateToken = async () => {
      try {
        const res = await fetch("/api/token");
        if (res.ok) {
          const data = await res.json();
          setToken(data.token);
        }
      } catch (err) {
        console.error("Failed to fetch token:", err);
      }
    };
    fetchOrCreateToken();
  }, []);

  useEffect(() => {
    return () => {
      if (copyFeedbackTimeout.current) {
        clearTimeout(copyFeedbackTimeout.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!data) {
      setResumeText(null);
      return;
    }

    const profile = data.user.profile;
    const resumeKey =
      profile?.defaultResume?.s3Key || (data.user.resumes.length ? data.user.resumes[0].s3Key : null);

    if (!resumeKey) {
      setResumeText(null);
      return;
    }

    const memoryCached = resumeTextCacheRef.current[resumeKey];
    if (memoryCached) {
      setResumeText(memoryCached);
      return;
    }

    const storageKey = `resume-text:${resumeKey}`;
    if (typeof window !== "undefined") {
      const sessionCached = window.sessionStorage.getItem(storageKey);
      if (sessionCached) {
        resumeTextCacheRef.current[resumeKey] = sessionCached;
        setResumeText(sessionCached);
        return;
      }
    }

    let cancelled = false;

    const fetchResumeText = async () => {
      try {
        const res = await fetch("/api/resume/text", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: resumeKey }),
        });
        if (!res.ok) {
          throw new Error(`Resume text request failed with status ${res.status}`);
        }
        const payload = await res.json();
        const text = typeof payload?.text === "string" ? payload.text : null;
        if (!cancelled && text) {
          resumeTextCacheRef.current[resumeKey] = text;
          if (typeof window !== "undefined") {
            try {
              window.sessionStorage.setItem(storageKey, text);
            } catch (err) {
              console.warn("RESUME_TEXT_SESSION_CACHE_FAILED", err);
            }
          }
          setResumeText(text);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to warm resume text cache:", err);
          setResumeText(null);
        }
      }
    };

    fetchResumeText();
    return () => {
      cancelled = true;
    };
  }, [data]);

  const copyToken = async () => {
    if (!token) return;

    try {
      await navigator.clipboard.writeText(token);
      setCopyFeedback({ message: "API token copied to clipboard.", tone: "success" });
    } catch (err) {
      console.error("Failed to copy token:", err);
      setCopyFeedback({
        message: "We couldn't copy automatically. Please copy the token manually.",
        tone: "error",
      });
    }

    if (copyFeedbackTimeout.current) {
      clearTimeout(copyFeedbackTimeout.current);
    }
    copyFeedbackTimeout.current = setTimeout(() => setCopyFeedback(null), 2600);
  };

  function DashboardSkeleton() {
    return (
      <div className={styles.dashboardSkeleton}>
        {/* Profile skeleton */}
        <div className={styles.skeletonHeader}>
          <div className={styles.skeletonAvatar}></div>
          <div className={styles.skeletonTextLarge}></div>
          <div className={styles.skeletonText}></div>
        </div>

        {/* Sections skeleton */}
        <div className={styles.skeletonSection}></div>
        <div className={styles.skeletonSection}></div>
        <div className={styles.skeletonSection}></div>
      </div>
    );
  }

  const fetchDashboardData = async () => {
    try {
      const response = await fetch("/api/dashboard");
      if (!response.ok) {
        throw new Error("Failed to fetch dashboard data");
      }
      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.dashboardContainer}>
        <DashboardSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.dashboardContainer}>
        <div className={styles.error}>Error: {error}</div>
        <button onClick={fetchDashboardData} className={styles.primaryButton}>
          Try Again
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className={styles.dashboardContainer}>
        <div className={styles.error}>No data available</div>
      </div>
    );
  }

  const { user } = data;
  const profile = user.profile;

  const firstName =
    (user.name || user.email.split("@")[0]).split(" ")[0] || "there";
  const displayName = user.name || user.email;
  const headline =
    profile?.headline ||
    `Let's keep your applications moving, ${firstName}.`;
  const summary =
    profile?.summary ||
    "JobPilot tracks every application, automates follow ups, and keeps your AI documents polished so you stay focused on the conversations that matter.";
  const location = profile?.location;
  const avatar = profile?.avatarUrl || "/profile.png";
  const trackedJobsCount = user.trackedJobs?.length ?? 0;
  const applicationsCount = data.metrics?.applicationsTracked ?? trackedJobsCount;
  const skillsCount = data.metrics?.skillsSynced ?? (profile?.skills?.length ?? 0);
  const defaultAnalyticsRegions = [
    "Pakistan",
    "Germany",
    "Canada",
    "United States",
    "United Arab Emirates",
    "Saudi Arabia",
    "United Kingdom",
    "Singapore",
    "Australia",
    "Netherlands",
    "France",
    "Spain",
    "India",
    "Brazil",
  ];

  const analyticsRegions = defaultAnalyticsRegions;
  const userNameParts = (user.name ?? "").split(" ").filter(Boolean);
  const lastName = userNameParts.length > 1 ? userNameParts.slice(1).join(" ") : undefined;
  const candidateDetails = {
    firstName,
    lastName,
    email: user.email,
    location,
    headline,
    linkedinUrl: profile?.linkedinUrl ?? undefined,
    portfolioUrl: profile?.portfolioUrl ?? undefined,
    githubUrl: profile?.githubUrl ?? undefined,
  };

  const resumeCount = user.resumes.length;
  const workflowsCount =
    data.metrics?.workflowsInMotion ??
    (Array.isArray(user.wizards) ? user.wizards.length : 0);

  const highlightCandidates: Array<string | null> = [
    applicationsCount > 0
      ? `${applicationsCount} active application${applicationsCount === 1 ? "" : "s"} in play`
      : "Track your first application to see momentum here",
    workflowsCount > 0
      ? `${workflowsCount} automation workflow${workflowsCount === 1 ? "" : "s"} running`
      : "Launch a workflow to automate follow-ups",
    resumeCount > 0
      ? `${resumeCount} resume${resumeCount === 1 ? "" : "s"} ready for quick apply`
      : "Upload a resume to unlock quick apply",
    skillsCount > 0
      ? `${skillsCount} skill${skillsCount === 1 ? "" : "s"} synced from your profile`
      : "Add skills to personalize job suggestions",
  ];

  const highlightEntries = highlightCandidates
    .filter((entry): entry is string => Boolean(entry))
    .filter((entry, index, array) => array.indexOf(entry) === index)
    .slice(0, 3);

  const primaryMetrics: DashboardMetricDisplay[] = [
    {
      label: "Active applications",
      value: applicationsCount,
      icon: FaBriefcase,
      tone: "primary",
      caption: "Progressing across your pipeline",
    },
    {
      label: "Workflows running",
      value: workflowsCount,
      icon: FaRocket,
      tone: "accent",
      caption: "Automation keeping touchpoints on schedule",
    },
    {
      label: "Skills synced",
      value: skillsCount,
      icon: FaChartLine,
      tone: "neutral",
      caption: "Fueling tailored matches & insights",
    },
  ];

  const secondaryMetrics: DashboardMetricDisplay[] = [
    {
      label: "Documents ready",
      actionLabel: "Open hub",
      href: "#documents",
      icon: FaFileAlt,
      tone: "muted",
      size: "compact",
      caption:
        resumeCount > 0
          ? `${resumeCount} stored for quick apply`
          : "Add a resume to unlock quick apply",
    },
    {
      label: "Tracked roles",
      value: trackedJobsCount,
      icon: FaClipboardList,
      tone: "muted",
      size: "compact",
      caption: "Watching high-priority leads",
    },
    {
      label: "API token",
      actionLabel: "Sync extension",
      href: "#api-token",
      icon: FaBolt,
      tone: "muted",
      size: "compact",
      caption: "Keep Chrome extension authenticated",
    },
  ];

  const metricToneClass = (tone?: DashboardMetricDisplay["tone"]) => {
    switch (tone) {
      case "primary":
        return styles.dashboardMetricPrimary;
      case "accent":
        return styles.dashboardMetricAccent;
      case "neutral":
        return styles.dashboardMetricNeutral;
      case "muted":
        return styles.dashboardMetricMuted;
      default:
        return "";
    }
  };

  const metricSizeClass = (size?: DashboardMetricDisplay["size"]) =>
    size === "compact" ? styles.dashboardMetricCompact : "";

  const joinedDateLabel = (() => {
    try {
      return new Intl.DateTimeFormat(undefined, {
        month: "short",
        year: "numeric",
      }).format(new Date(user.createdAt));
    } catch {
      return null;
    }
  })();

  const heroFootnotes: string[] = [
    joinedDateLabel ? `Member since ${joinedDateLabel}` : null,
    profile?.defaultResume?.title
      ? `Primary resume · ${profile.defaultResume.title}`
      : null,
  ].filter((entry): entry is string => Boolean(entry));

  return (
    <main className={styles.dashboardContainer}>
      <Navbar />
      <div className={styles.dashboardInner}>
        <section className={styles.dashboardHero}>
          <div className={styles.dashboardHeroContent}>
            <span className={styles.dashboardHeroBadge}>
              <FaRocket />
              JobPilot Dashboard
            </span>
            <h1 className={styles.dashboardHeroTitle}>
              Welcome back, {firstName}
            </h1>
            <p className={styles.dashboardHeroSubtitle}>{summary}</p>
            {location && (
              <span className={styles.dashboardHeroLocation}>
                <FaMapMarkerAlt /> {location}
              </span>
            )}
            <div className={styles.dashboardHeroActions}>
              <Link href="/profile" className={styles.dashboardHeroAction}>
                Update profile
                <FaArrowRight />
              </Link>
              <Link
                href="#applications"
                className={`${styles.dashboardHeroAction} ${styles.dashboardHeroActionSecondary}`}
              >
                View tracker
              </Link>
            </div>
          </div>

          <div className={styles.dashboardHeroMeta}>
            <div className={styles.dashboardHeroProfile}>
              <img
                src={avatar}
                alt={`${displayName} avatar`}
                className={styles.dashboardHeroAvatar}
              />
              <div className={styles.dashboardHeroProfileInfo}>
                <span className={styles.dashboardHeroName}>{displayName}</span>
                <span className={styles.dashboardHeroTagline}>{headline}</span>
              </div>
            </div>
            {heroFootnotes.length > 0 && (
              <div className={styles.dashboardHeroMetaFootnotes}>
                {heroFootnotes.map((note) => (
                  <span key={note}>{note}</span>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* <section className={styles.dashboardSummaryGrid}>
          <div className={styles.dashboardHighlightCard}>
            <div className={styles.dashboardHighlightHeader}>
              <span className={styles.dashboardHighlightBadge}>Today’s momentum</span>
              <h2>Keep the pipeline warm</h2>
            </div>
            <ul className={styles.dashboardHighlightList}>
              {highlightEntries.map((entry, index) => (
                <li key={`${entry}-${index}`}>
                  <span className={styles.dashboardHighlightIcon}>
                    <FaCheckCircle />
                  </span>
                  <span>{entry}</span>
                </li>
              ))}
            </ul>
            <Link href="#applications" className={styles.dashboardHighlightLink}>
              Review application tracker
              <FaArrowRight />
            </Link>
          </div>
          {primaryMetrics.map((metric) => {
            const toneClass = metricToneClass(metric.tone);
            const sizeClass = metricSizeClass(metric.size);
            return (
              <div
                key={metric.label}
                className={`${styles.dashboardMetric} ${toneClass} ${sizeClass} ${
                  !metric.icon ? styles.dashboardMetricNoIcon : ""
                }`}
              >
                {metric.icon && (
                  <span className={styles.dashboardMetricIconWrap}>
                    <metric.icon />
                  </span>
                )}
                <div className={styles.dashboardMetricContent}>
                  <span className={styles.dashboardMetricLabel}>{metric.label}</span>
                  {typeof metric.value === "number" ? (
                    <span className={styles.dashboardMetricValue}>
                      {metric.value.toLocaleString()}
                    </span>
                  ) : metric.href ? (
                    <a href={metric.href} className={styles.dashboardMetricLink}>
                      {metric.actionLabel ?? "Open"}
                      <FaArrowRight />
                    </a>
                  ) : null}
                  {metric.caption && (
                    <span className={styles.dashboardMetricCaption}>{metric.caption}</span>
                  )}
                </div>
              </div>
            );
          })}
        </section> */}

        {/* <section className={styles.dashboardMetricStrip}>
          {secondaryMetrics.map((metric) => {
            const toneClass = metricToneClass(metric.tone);
            const sizeClass = metricSizeClass(metric.size);
            return (
              <div
                key={metric.label}
                className={`${styles.dashboardMetric} ${styles.dashboardMetricSecondary} ${toneClass} ${sizeClass} ${
                  !metric.icon ? styles.dashboardMetricNoIcon : ""
                }`}
              >
                {metric.icon && (
                  <span className={styles.dashboardMetricIconWrap}>
                    <metric.icon />
                  </span>
                )}
                <div className={styles.dashboardMetricContent}>
                  <span className={styles.dashboardMetricLabel}>{metric.label}</span>
                  {typeof metric.value === "number" ? (
                    <span className={styles.dashboardMetricValue}>
                      {metric.value.toLocaleString()}
                    </span>
                  ) : metric.href ? (
                    <a href={metric.href} className={styles.dashboardMetricLink}>
                      {metric.actionLabel ?? "Open"}
                      <FaArrowRight />
                    </a>
                  ) : null}
                  {metric.caption && (
                    <span className={styles.dashboardMetricCaption}>{metric.caption}</span>
                  )}
                </div>
              </div>
            );
          })}
        </section> */}

        <div className={styles.dashboardSectionsStack}>
          <section id="newsfeed" className={styles.dashboardSection}>
            <Newsfeed />
          </section>

          <section id="activity" className={styles.dashboardSection}>
            <UserActivityAnalytics />
          </section>

          <section id="analytics" className={styles.dashboardSection}>
            <AnalyticsSection
              skills={profile?.skills || []}
              regions={analyticsRegions.length > 0 ? analyticsRegions : ["Remote"]}
            />
          </section>

          <div className={styles.dashboardSplit}>
            <section className={styles.dashboardSection}>
              <SkillsSection userSkills={profile?.skills || []} variant="compact" />
            </section>
            <section id="documents" className={styles.dashboardSection}>
              <ResumeSection
                resumeKey={
                  profile?.defaultResume?.s3Key ||
                  (user.resumes.length > 0 ? user.resumes[0].s3Key : null)
                }
              />
              <DocumentsHubSection variant="compact" />
            </section>
          </div>

          <section id="applications" className={styles.dashboardSection}>
            <UnifiedApplicationTracker
              userSkills={profile?.skills || []}
              resumeKey={
                profile?.defaultResume?.s3Key ||
                (user.resumes.length > 0 ? user.resumes[0].s3Key : null)
              }
              personalDetails={candidateDetails}
              profileSummary={profile?.summary ?? null}
              resumeText={resumeText}
            />
          </section>

          <section className={styles.dashboardSection}>
            <ProjectsSection userProjects={profile?.projects || []} />
          </section>

          <div className={styles.dashboardSplit}>
            <section className={styles.dashboardSection}>
              <RecommendationsSection
                userRecommendations={profile?.recommendations || []}
              />
            </section>
            <section className={styles.dashboardSection}>
              <BlogSection userBlogs={profile?.blogs || []} />
            </section>
          </div>

          <section className={styles.dashboardSection}>
            <ContactSection userProfile={profile} userEmail={user.email} />
          </section>

          <section id="api-token" className={styles.dashboardSection}>
            <div className={styles.apiTokenCard}>
              <div className={styles.apiTokenHeader}>
                <span className={styles.apiTokenBadge}>Chrome extension</span>
                <h3>API token for your JobPilot Easy Apply</h3>
                <p>
                  Authenticate the extension on each browser. Copy the token below, open the JobPilot Easy
                  Apply Chrome extension, and paste it into the settings so tracking stays synced. Rotate
                  the token whenever you install on a new device or want to invalidate old sessions.
                </p>
              </div>

              {token ? (
                <div className={styles.tokenBox}>
                  <code>
                    {token.slice(0, 6)}••••••••••{token.slice(-4)}
                  </code>
                  <div className={styles.tokenActions}>
                    <button onClick={copyToken} className={styles.copyButton}>
                      Copy token
                    </button>
                    <button
                      onClick={async () => {
                        const res = await fetch("/api/token", { method: "POST" });
                        const data = await res.json();
                        setToken(data.token);
                      }}
                      className={styles.regenerateButton}
                    >
                      Refresh token
                    </button>
                  </div>
                </div>
              ) : (
                <div className={styles.tokenBox}>
                  <span>Generating your secure token…</span>
                </div>
              )}

              {copyFeedback && (
                <div
                  className={`${styles.tokenFeedback} ${
                    copyFeedback.tone === "error" ? styles.tokenFeedbackError : ""
                  }`}
                >
                  {copyFeedback.tone === "success" ? "✅" : "⚠️"} {copyFeedback.message}
                </div>
              )}

              <p className={styles.tokenHelper}>
                Tip: paste the token into the extension settings, then use refresh here whenever you want to
                revoke access or generate a new token for another browser.
              </p>
            </div>
          </section>

          <section className={styles.dashboardSection}>
            <ConnectLinksFooter
              linkedinUrl={profile?.linkedinUrl}
              githubUrl={profile?.githubUrl}
              portfolioUrl={profile?.portfolioUrl}
            />
          </section>
        </div>
      </div>
      <style jsx global>{`
        html {
          scroll-behavior: smooth;
        }
      `}</style>
      <GroqChatWidget />
    </main>
  );
}
