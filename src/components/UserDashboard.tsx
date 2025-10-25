"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import styles from "../styles/Auth.module.css";

// Import all the original portfolio sections
import Navbar from "@/components/Navbar";
import SkillsSection from "./SkillsSection";
import ResumeSection from "./ResumeSection";
import ProjectsSection from "./ProjectsSection";
import UnifiedApplicationTracker from "./UnifiedApplicationTracker";
import RecommendationsSection from "./RecommendationsSection";
import BlogSection from "./BlogSection";
import ContactSection from "./ContactSection";
import ConnectsSection from "./ConnectsSection";
import ConnectLinksFooter from "./ConnectLinksFooter";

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
  };
}

export default function UserDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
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

  const generateToken = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/token", { method: "POST" });
      if (!res.ok) throw new Error("Failed to generate token");
      const data = await res.json();
      setToken(data.token);
    } catch (err) {
      console.error(err);
      alert("Error generating token");
    } finally {
      setLoading(false);
    }
  };

  const copyToken = () => {
    if (token) {
      navigator.clipboard.writeText(token);
      alert("Token copied to clipboard!");
    }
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

  // Create dynamic intro section based on user data
  const IntroSection = (
    <section className={styles.introSection}>
      {/* Profile photo (with fallback) */}
      <img
        src={profile?.avatarUrl || "/profile.png"}
        alt={`${user.name || user.email} profile`}
        className={styles.profilePhoto}
      />

      {/* Greeting (headline prioritized to avoid duplicate name) */}
      <h1 className={styles.introTitle}>
        Hi, I&apos;m {profile?.headline || user.name || user.email.split("@")[0]}
      </h1>

      {/* Summary (with fallback) */}
      <p className={styles.introText}>
        {profile?.summary ||
          "I'm a full-stack developer who loves turning complex problems into elegant, scalable solutions."}
      </p>

      {/* Location (if available) */}
      {profile?.location && (
        <p className={styles.introLocation}>📍 {profile.location}</p>
      )}

      {/* Friendly CTA */}
      <p className={styles.introCTA}>Let’s build something great together 🚀</p>
    </section>
  );

  return (
    <main className={styles.dashboardContainer}>
      <Navbar />
      <div className={styles.container}>
        {IntroSection}

        {/* Skills Section - will use user's skills */}
        <div className={styles.dashboardSection}>
          <SkillsSection userSkills={profile?.skills || []} />
        </div>

        {/* Resume Section */}
        <div className={styles.dashboardSection}>
          <div className={styles.dashboardSection}>
            <ResumeSection
              resumeKey={
                profile?.defaultResume?.s3Key ||
                (user.resumes.length > 0 ? user.resumes[0].s3Key : null)
              }
            />
          </div>        </div>

        {/* Projects Section - will use user's projects */}
        <div className={styles.dashboardSection}>
          <ProjectsSection userProjects={profile?.projects || []} />
        </div>

        {/* Unified Application Tracker */}
        <div className={styles.dashboardSection}>
          <UnifiedApplicationTracker
            userSkills={profile?.skills || []}
            resumeKey={
              profile?.defaultResume?.s3Key ||
              (user.resumes.length > 0 ? user.resumes[0].s3Key : null)
            }
          />
        </div>

        {/* Recommendations Section - will use user's recommendations */}
        <div className={styles.dashboardSection}>
          <RecommendationsSection userRecommendations={profile?.recommendations || []} />
        </div>

        {/* Blog Section - will use user's blogs */}
        <div className={styles.dashboardSection}>
          <BlogSection userBlogs={profile?.blogs || []} />
        </div>

        {/* Contact Section */}
        <div className={styles.dashboardSection}>
          <ContactSection userProfile={profile} userEmail={user.email} />
        </div>

        {/* API Token Section (better placement) */}
        <div className={styles.dashboardSection}>
          <div className={styles.apiTokenCard}>
            <h3>API Token for Chrome Extension</h3>
            <p>This token connects your JobPilot Easy Apply extension securely.</p>

            {token ? (
              <div className={styles.tokenBox}>
                <code>{token.slice(0, 6)}••••••••••{token.slice(-4)}</code>
                <div className={styles.tokenActions}>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(token);
                    }}
                    className={styles.copyButton}
                  >
                    Copy
                  </button>
                  <button
                    onClick={async () => {
                      const res = await fetch("/api/token", { method: "POST" });
                      const data = await res.json();
                      setToken(data.token);
                    }}
                    className={styles.regenerateButton}
                  >
                    ↻ Regenerate Token
                  </button>
                </div>
              </div>
            ) : (
              <p>Generating your token...</p>
            )}
          </div>
        </div>

        {/* Connect Links Footer */}
        <ConnectLinksFooter
          linkedinUrl={profile?.linkedinUrl}
          githubUrl={profile?.githubUrl}
          portfolioUrl={profile?.portfolioUrl}
        />
      </div>
      <style jsx global>{`
        html {
          scroll-behavior: smooth;
        }
      `}</style>
    </main>
  );
}
