"use client";

import { useState, useEffect, useRef } from "react";
import Sidebar from "./Sidebar";
import LinkedInNewsfeed from "./LinkedInNewsfeed";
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
import styles from "../styles/Dashboard.module.css";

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
  projects: any[];
  blogs: any[];
  recommendations: any[];
  defaultResumeId?: string | null;
  defaultResume?: any | null;
}

interface DashboardData {
  user: {
    id: string;
    email: string;
    name: string | null;
    createdAt: string;
    profile: UserProfile | null;
    resumes: any[];
    applications: any[];
    wizards: any[];
    trackedJobs?: any[];
  };
  metrics?: any;
}

export default function ModernDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState("newsfeed");
  const resumeTextCacheRef = useRef<Record<string, string>>({});
  const [resumeText, setResumeText] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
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
          // Resume text is optional, don't throw error
          console.warn("Resume text not available");
          return;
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
      <div className={styles.dashboardLayout}>
        <Sidebar />
        <main className={styles.dashboardMain}>
          <div className={styles.dashboardContent}>
            <div className={styles.card}>
              <div style={{ textAlign: "center", padding: "3rem" }}>
                <div style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>Loading...</div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className={styles.dashboardLayout}>
        <Sidebar />
        <main className={styles.dashboardMain}>
          <div className={styles.dashboardContent}>
            <div className={styles.card}>
              <div style={{ textAlign: "center", padding: "3rem" }}>
                <div style={{ fontSize: "1.5rem", marginBottom: "1rem", color: "var(--dashboard-error)" }}>
                  {error || "No data available"}
                </div>
                <button onClick={fetchDashboardData} className={styles.btn + " " + styles.btnPrimary}>
                  Try Again
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const { user } = data;
  const profile = user.profile;
  const firstName = (user.name || user.email.split("@")[0]).split(" ")[0] || "there";
  const analyticsRegions = [
    "Pakistan", "Germany", "Canada", "United States", "United Arab Emirates",
    "Saudi Arabia", "United Kingdom", "Singapore", "Australia", "Netherlands",
    "France", "Spain", "India", "Brazil",
  ];

  const candidateDetails = {
    firstName,
    lastName: (user.name ?? "").split(" ").slice(1).join(" ") || undefined,
    email: user.email,
    location: profile?.location ?? undefined,
    headline: profile?.headline ?? undefined,
    linkedinUrl: profile?.linkedinUrl ?? undefined,
    portfolioUrl: profile?.portfolioUrl ?? undefined,
    githubUrl: profile?.githubUrl ?? undefined,
  };

  return (
    <div className={styles.dashboardLayout}>
      <Sidebar />
      <main className={styles.dashboardMain}>
        <div className={`${styles.dashboardContent} ${styles.dashboardContentWithNewsfeed}`}>
          {/* Newsfeed Section */}
          <section id="newsfeed" className={styles.newsfeedSection}>
            <LinkedInNewsfeed />
          </section>

          {/* Main Content Area */}
          <div className={styles.mainContentArea}>
            {/* Activity Section */}
            <section id="activity" className={styles.card} style={{ marginBottom: "2rem" }}>
            <div className={styles.cardHeader}>
              <div>
                <h2 className={styles.cardTitle}>Activity Analytics</h2>
                <p className={styles.cardSubtitle}>Track your job search activity</p>
              </div>
            </div>
            <UserActivityAnalytics />
          </section>

          {/* Analytics Section */}
          <section id="analytics" className={styles.card} style={{ marginBottom: "2rem" }}>
            <div className={styles.cardHeader}>
              <div>
                <h2 className={styles.cardTitle}>Market Analytics</h2>
                <p className={styles.cardSubtitle}>Job market insights based on your skills</p>
              </div>
            </div>
            <AnalyticsSection
              skills={profile?.skills || []}
              regions={analyticsRegions.length > 0 ? analyticsRegions : ["Remote"]}
            />
          </section>

          {/* Skills & Documents Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <h2 className={styles.cardTitle}>Skills</h2>
                  <p className={styles.cardSubtitle}>Your technical expertise</p>
                </div>
              </div>
              <SkillsSection userSkills={profile?.skills || []} variant="compact" />
            </section>

            <section id="documents" className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <h2 className={styles.cardTitle}>Documents</h2>
                  <p className={styles.cardSubtitle}>Resumes and cover letters</p>
                </div>
              </div>
              <ResumeSection
                resumeKey={
                  profile?.defaultResume?.s3Key ||
                  (user.resumes.length > 0 ? user.resumes[0].s3Key : null)
                }
              />
              <DocumentsHubSection variant="compact" />
            </section>
          </div>

          {/* Applications Section */}
          <section id="applications" className={styles.card} style={{ marginBottom: "2rem" }}>
            <div className={styles.cardHeader}>
              <div>
                <h2 className={styles.cardTitle}>Application Tracker</h2>
                <p className={styles.cardSubtitle}>Manage your job applications</p>
              </div>
            </div>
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

          {/* Projects Section */}
          <section id="projects" className={styles.card} style={{ marginBottom: "2rem" }}>
            <div className={styles.cardHeader}>
              <div>
                <h2 className={styles.cardTitle}>Projects</h2>
                <p className={styles.cardSubtitle}>Showcase your work</p>
              </div>
            </div>
            <ProjectsSection userProjects={profile?.projects || []} />
          </section>

          {/* Recommendations & Blog Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <h2 className={styles.cardTitle}>Recommendations</h2>
                  <p className={styles.cardSubtitle}>What others say about you</p>
                </div>
              </div>
              <RecommendationsSection userRecommendations={profile?.recommendations || []} />
            </section>

            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <h2 className={styles.cardTitle}>Blog & Articles</h2>
                  <p className={styles.cardSubtitle}>Your published content</p>
                </div>
              </div>
              <BlogSection userBlogs={profile?.blogs || []} />
            </section>
          </div>

          {/* Contact Section */}
          <section className={styles.card} style={{ marginBottom: "2rem" }}>
            <div className={styles.cardHeader}>
              <div>
                <h2 className={styles.cardTitle}>Contact</h2>
                <p className={styles.cardSubtitle}>Get in touch</p>
              </div>
            </div>
            <ContactSection userProfile={profile} userEmail={user.email} />
          </section>

          {/* Connect Links */}
          <section className={styles.card}>
            <ConnectLinksFooter
              linkedinUrl={profile?.linkedinUrl}
              githubUrl={profile?.githubUrl}
              portfolioUrl={profile?.portfolioUrl}
            />
          </section>
          </div>
        </div>
      </main>
      <GroqChatWidget />
    </div>
  );
}

