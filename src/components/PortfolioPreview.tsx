"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "../styles/Portfolio.module.css";
import SkillsSection from "./SkillsSection";
import ResumeSection from "./ResumeSection";
import ProjectsSection from "./ProjectsSection";
import RecommendationsSection from "./RecommendationsSection";
import BlogSection from "./BlogSection";
import ContactSection from "./ContactSection";
import ConnectLinksFooter from "./ConnectLinksFooter";
import PortfolioPreviewNavbar from "./PortfolioPreviewNavbar";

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
      <main className={styles.previewPage}>
        <PortfolioPreviewNavbar />
        <div className={styles.previewHero}>
          <div className={styles.previewSkeletonAvatar}></div>
          <div className={styles.previewSkeletonLine}></div>
          <div className={styles.previewSkeletonLine}></div>
        </div>
      </main>
    );
  }

  if (error || !data?.user) {
    return (
      <main className={styles.previewPage}>
        <PortfolioPreviewNavbar />
        <div className={styles.previewHero}>
          <p className={styles.previewError}>
            {error ?? "Portfolio data is not available yet."}
          </p>
        </div>
      </main>
    );
  }

  const profile = data.user.profile;
  const fullName = data.user.name ?? data.user.email;
  const resumeKey =
    profile?.defaultResume?.s3Key ||
    (data.user.resumes.length > 0 ? data.user.resumes[0].s3Key : null);

  return (
    <main className={styles.previewPage}>
      <PortfolioPreviewNavbar />
      <div className={styles.previewNav}>
        <Link href="/dashboard" className={styles.previewBackButton}>
          ← Back to dashboard
        </Link>
      </div>
      <header className={styles.previewHero}>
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
        <div className={`${styles.previewSectionBlock} ${styles.section}`}>
          <SkillsSection userSkills={profile?.skills || []} />
        </div>

        <div className={`${styles.previewSectionBlock} ${styles.section}`}>
          <ResumeSection resumeKey={resumeKey} />
        </div>

        <div className={`${styles.previewSectionBlock} ${styles.section}`}>
          <ProjectsSection userProjects={profile?.projects || []} />
        </div>

        <div className={`${styles.previewSectionBlock} ${styles.section}`}>
          <RecommendationsSection
            userRecommendations={profile?.recommendations || []}
          />
        </div>

        <div className={`${styles.previewSectionBlock} ${styles.section}`}>
          <BlogSection userBlogs={profile?.blogs || []} />
        </div>

        <div className={`${styles.previewSectionBlock} ${styles.section}`}>
          <ContactSection userProfile={profile} userEmail={data.user.email} />
        </div>

        <div className={`${styles.previewSectionBlock} ${styles.section}`}>
          <ConnectLinksFooter
            linkedinUrl={profile?.linkedinUrl}
            githubUrl={profile?.githubUrl}
            portfolioUrl={profile?.portfolioUrl ?? `mailto:${data.user.email}`}
          />
        </div>
      </div>

      <div className={styles.previewExportBar}>
        <h2>Share your current snapshot</h2>
        <p>
          Generate a standalone HTML portfolio that mirrors this view and store
          it on S3 for easy sharing with employers.
        </p>
        <button
          type="button"
          onClick={handleExport}
          disabled={exporting}
          className={styles.previewExportButton}
        >
          {exporting ? "Exporting…" : "Export to shareable HTML"}
        </button>

        {exportSuccess && (
          <div className={styles.previewExportMessage}>
            {(exportSuccess.shareUrl || exportSuccess.sharePath) && (
              <div className={styles.previewShareRow}>
                <a
                  href={
                    exportSuccess.shareUrl || exportSuccess.sharePath || "#"
                  }
                  target="_blank"
                  rel="noopener noreferrer"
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
                  className={styles.previewCopyButton}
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
                >
                  Open share link
                </a>
              )}
            {exportSuccess.expiresInHours && (
              <small>
                Share links remain active for approximately{" "}
                {exportSuccess.expiresInHours} hours.
              </small>
            )}
          </div>
        )}

        {exportError && (
          <p className={styles.previewExportError}>{exportError}</p>
        )}

        {copyMessage && (
          <p className={styles.previewCopyMessage}>{copyMessage}</p>
        )}
      </div>
    </main>
  );
}
