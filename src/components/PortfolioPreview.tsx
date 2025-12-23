"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "../styles/Portfolio.module.css";
import dashboardStyles from "../styles/Dashboard.module.css";
import SkillsSection from "./SkillsSection";
import ResumeSection from "./ResumeSection";
import ProjectsSection from "./ProjectsSection";
import RecommendationsSection from "./RecommendationsSection";
import BlogSection from "./BlogSection";
import ContactSection from "./ContactSection";
import ConnectLinksFooter from "./ConnectLinksFooter";
import Sidebar from "./Sidebar";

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

interface Resume {
  id: string;
  userId: string;
  title: string;
  s3Key: string;
  createdAt: string;
  updatedAt: string;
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
  defaultResume?: Resume | null;
}

interface DashboardData {
  user: {
    id: string;
    email: string;
    name: string | null;
    profile: UserProfile | null;
    resumes: Resume[];
  };
}

type ExportSuccess = {
  key: string;
  signedUrl?: string;
  publicUrl?: string;
  expiresInHours?: number;
  shareUrl?: string;
  sharePath?: string;
};

export default function PortfolioPreview() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<ExportSuccess | null>(null);
  const [copyMessage, setCopyMessage] = useState<string | null>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const fetchPreviewData = async () => {
      try {
        const res = await fetch("/api/dashboard");
        if (!res.ok) {
          throw new Error("Unable to load portfolio data.");
        }
        const payload = await res.json();
        setData({
          user: {
            id: payload.user.id,
            email: payload.user.email,
            name: payload.user.name,
            profile: payload.user.profile,
            resumes: payload.user.resumes,
          },
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchPreviewData();
  }, []);

  const handleExport = async () => {
    setExporting(true);
    setExportError(null);
    setExportSuccess(null);

    try {
      const res = await fetch("/api/portfolio/export", {
        method: "POST",
      });

      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload?.error || "Failed to export portfolio.");
      }

      setExportSuccess(payload);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "Failed to export portfolio."
      );
    } finally {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
        copyTimeoutRef.current = null;
      }
      setExporting(false);
    }
  };

  const handleCopyShareLink = async (shareUrl: string) => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyMessage("Share link copied to clipboard.");
    } catch {
      setCopyMessage("Copy failed. Try selecting the link manually.");
    } finally {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = setTimeout(() => setCopyMessage(null), 2400);
    }
  };

  useEffect(
    () => () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
        copyTimeoutRef.current = null;
      }
    },
    []
  );

  if (loading) {
    return (
      <div className={dashboardStyles.dashboardLayout}>
        <Sidebar />
        <main className={dashboardStyles.dashboardMain}>
          <div className={dashboardStyles.dashboardContent}>
            <div className={dashboardStyles.card}>
              <div style={{ textAlign: "center", padding: "3rem" }}>
                <div style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>Loading portfolio...</div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error || !data?.user) {
    return (
      <div className={dashboardStyles.dashboardLayout}>
        <Sidebar />
        <main className={dashboardStyles.dashboardMain}>
          <div className={dashboardStyles.dashboardContent}>
            <div className={dashboardStyles.card}>
              <div style={{ textAlign: "center", padding: "3rem" }}>
                <p className={styles.previewError}>
                  {error ?? "Portfolio data is not available yet."}
                </p>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const profile = data.user.profile;
  const fullName = data.user.name ?? data.user.email;
  const resumeKey =
    profile?.defaultResume?.s3Key ||
    (data.user.resumes.length > 0 ? data.user.resumes[0].s3Key : null);

  return (
    <div className={dashboardStyles.dashboardLayout}>
      <Sidebar />
      <main className={dashboardStyles.dashboardMain}>
        <div className={dashboardStyles.dashboardContent}>
          <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "0 1rem" }}>
          <div className={dashboardStyles.card} style={{ marginBottom: "2rem" }}>
            <div className={dashboardStyles.cardHeader}>
              <div>
                <h1 className={dashboardStyles.cardTitle}>Portfolio Preview</h1>
                <p className={dashboardStyles.cardSubtitle}>Your professional portfolio</p>
              </div>
            </div>
          </div>
          <header className={styles.previewHero} style={{ background: "transparent", padding: "2rem 0" }}>
        <img
          src={profile?.avatarUrl || "/profile.png"}
          alt={`${fullName} avatar`}
          className={styles.previewAvatar}
        />
        <h1 className={styles.previewTitle}>{fullName}</h1>
        {profile?.headline && (
          <p className={styles.previewHeadline}>{profile.headline}</p>
        )}
        {profile?.summary && (
          <p className={styles.previewSummary}>{profile.summary}</p>
        )}
        <div className={styles.previewMeta}>
          {profile?.location && <span>{profile.location}</span>}
        </div>
      </header>

          <div className={styles.previewSectionsWrapper}>
            <div className={dashboardStyles.card} style={{ marginBottom: "1.5rem" }}>
              <SkillsSection userSkills={profile?.skills || []} />
            </div>

            <div className={dashboardStyles.card} style={{ marginBottom: "1.5rem" }}>
              <ResumeSection resumeKey={resumeKey} />
            </div>

            <div className={dashboardStyles.card} style={{ marginBottom: "1.5rem" }}>
              <ProjectsSection userProjects={profile?.projects || []} />
            </div>

            <div className={dashboardStyles.card} style={{ marginBottom: "1.5rem" }}>
              <RecommendationsSection
                userRecommendations={profile?.recommendations || []}
              />
            </div>

            <div className={dashboardStyles.card} style={{ marginBottom: "1.5rem" }}>
              <BlogSection userBlogs={profile?.blogs || []} />
            </div>

            <div className={dashboardStyles.card} style={{ marginBottom: "1.5rem" }}>
              <ContactSection userProfile={profile} userEmail={data.user.email} />
            </div>

            <div className={dashboardStyles.card} style={{ marginBottom: "1.5rem" }}>
              <ConnectLinksFooter
                linkedinUrl={profile?.linkedinUrl}
                githubUrl={profile?.githubUrl}
                portfolioUrl={profile?.portfolioUrl ?? `mailto:${data.user.email}`}
              />
            </div>
          </div>

          <div className={dashboardStyles.card}>
            <div className={dashboardStyles.cardHeader}>
              <div>
                <h2 className={dashboardStyles.cardTitle}>Share your portfolio</h2>
                <p className={dashboardStyles.cardSubtitle}>
                  Generate a standalone HTML portfolio that mirrors this view and store
                  it on S3 for easy sharing with employers.
                </p>
              </div>
            </div>
            <div style={{ padding: "1rem 0" }}>
              <button
                type="button"
                onClick={handleExport}
                disabled={exporting}
                className={dashboardStyles.btn + " " + dashboardStyles.btnPrimary}
              >
                {exporting ? "Exporting…" : "Export to shareable HTML"}
              </button>

              {exportSuccess && (
                <div style={{ marginTop: "1.5rem", padding: "1rem", background: "#f3f2ef", borderRadius: "8px" }}>
                  {(exportSuccess.shareUrl || exportSuccess.sharePath) && (
                    <div style={{ display: "flex", gap: "1rem", alignItems: "center", marginBottom: "1rem" }}>
                      <a
                        href={
                          exportSuccess.shareUrl || exportSuccess.sharePath || "#"
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className={dashboardStyles.btn + " " + dashboardStyles.btnSecondary}
                      >
                        Open share link
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyShareLink(
                            exportSuccess.shareUrl ||
                              new URL(
                                exportSuccess.sharePath!,
                                window.location.origin
                              ).toString()
                          )
                        }
                        className={dashboardStyles.btn + " " + dashboardStyles.btnSecondary}
                      >
                        Copy link
                      </button>
                    </div>
                  )}
                  {!exportSuccess.shareUrl &&
                    !exportSuccess.sharePath &&
                    (exportSuccess.signedUrl || exportSuccess.publicUrl) && (
                      <a
                        href={exportSuccess.signedUrl || exportSuccess.publicUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={dashboardStyles.btn + " " + dashboardStyles.btnSecondary}
                      >
                        Open share link
                      </a>
                    )}
                  {exportSuccess.expiresInHours && (
                    <small style={{ display: "block", marginTop: "0.5rem", color: "var(--dashboard-text-muted)" }}>
                      Share links remain active for approximately{" "}
                      {exportSuccess.expiresInHours} hours.
                    </small>
                  )}
                </div>
              )}

              {exportError && (
                <p style={{ marginTop: "1rem", color: "var(--dashboard-error)" }}>{exportError}</p>
              )}

              {copyMessage && (
                <p style={{ marginTop: "1rem", color: "var(--dashboard-accent)" }}>{copyMessage}</p>
              )}
            </div>
          </div>
          </div>
        </div>
      </main>
    </div>
  );
}
