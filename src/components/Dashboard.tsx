"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import styles from "../styles/Portfolio.module.css";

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

interface DashboardData {
  user: {
    id: string;
    email: string;
    name: string | null;
    createdAt: string;
    profile: UserProfile | null;
    applications: Application[];
    wizards: Wizard[];
  };
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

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

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.href = "/login";
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  if (loading) {
    return (
      <div className={styles.dashboardContainer}>
        <div className={styles.loading}>Loading your dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.dashboardContainer}>
        <div className={styles.error}>Error: {error}</div>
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

  return (
    <div className={styles.dashboardContainer}>
      {/* Header */}
      <div className={styles.dashboardHeader}>
        <div className={styles.dashboardTitle}>
          <h1>Welcome back, {user.name || user.email}!</h1>
          <p>Here's your portfolio dashboard</p>
        </div>
        <div className={styles.dashboardActions}>
          <Link href="/profile" className={styles.secondaryButton}>
            Edit Profile
          </Link>
          <button onClick={handleLogout} className={styles.primaryButton}>
            Logout
          </button>
        </div>
      </div>

      {/* Profile Overview */}
      {profile ? (
        <div className={styles.dashboardSection}>
          <h2>Profile Overview</h2>
          <div className={styles.profileCard}>
            {profile.avatarUrl && (
              <img src={profile.avatarUrl} alt="Profile" className={styles.profileAvatar} />
            )}
            <div className={styles.profileInfo}>
              <h3>{profile.headline || "No headline set"}</h3>
              <p className={styles.profileSummary}>{profile.summary || "No summary provided"}</p>
              <div className={styles.profileDetails}>
                <span className={styles.profileLocation}>{profile.location || "Location not set"}</span>
                <div className={styles.profileSkills}>
                  {profile.skills.length > 0 ? (
                    profile.skills.map((skill, index) => (
                      <span key={index} className={styles.skillTag}>
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className={styles.noData}>No skills added</span>
                  )}
                </div>
              </div>
              <div className={styles.profileLinks}>
                {profile.linkedinUrl && (
                  <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer" className={styles.profileLink}>
                    LinkedIn
                  </a>
                )}
                {profile.githubUrl && (
                  <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer" className={styles.profileLink}>
                    GitHub
                  </a>
                )}
                {profile.portfolioUrl && (
                  <a href={profile.portfolioUrl} target="_blank" rel="noopener noreferrer" className={styles.profileLink}>
                    Portfolio
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className={styles.dashboardSection}>
          <div className={styles.emptyState}>
            <h2>Complete Your Profile</h2>
            <p>You haven't set up your profile yet. Complete it to see your portfolio dashboard.</p>
            <Link href="/profile" className={styles.primaryButton}>
              Set Up Profile
            </Link>
          </div>
        </div>
      )}

      {/* Projects */}
      {profile?.projects && profile.projects.length > 0 && (
        <div className={styles.dashboardSection}>
          <h2>Projects ({profile.projects.length})</h2>
          <div className={styles.projectsGrid}>
            {profile.projects.map((project) => (
              <div key={project.id} className={styles.projectCard}>
                {project.thumbnail && (
                  <img src={project.thumbnail} alt={project.title} className={styles.projectThumbnail} />
                )}
                <div className={styles.projectInfo}>
                  <h3>{project.title}</h3>
                  <p>{project.description || "No description"}</p>
                  {project.link && (
                    <a href={project.link} target="_blank" rel="noopener noreferrer" className={styles.projectLink}>
                      View Project
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Blogs */}
      {profile?.blogs && profile.blogs.length > 0 && (
        <div className={styles.dashboardSection}>
          <h2>Blog Posts ({profile.blogs.length})</h2>
          <div className={styles.blogsList}>
            {profile.blogs.map((blog) => (
              <div key={blog.id} className={styles.blogCard}>
                <a href={blog.url} target="_blank" rel="noopener noreferrer" className={styles.blogLink}>
                  {blog.url}
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      {profile?.recommendations && profile.recommendations.length > 0 && (
        <div className={styles.dashboardSection}>
          <h2>Recommendations ({profile.recommendations.length})</h2>
          <div className={styles.recommendationsGrid}>
            {profile.recommendations.map((rec) => (
              <div key={rec.id} className={styles.recommendationCard}>
                <div className={styles.recommendationHeader}>
                  {rec.authorImage && (
                    <img src={rec.authorImage} alt={rec.authorName} className={styles.recommendationAvatar} />
                  )}
                  <div>
                    <h4>{rec.authorName}</h4>
                    {rec.authorTitle && <p className={styles.recommendationTitle}>{rec.authorTitle}</p>}
                  </div>
                </div>
                <p className={styles.recommendationContent}>"{rec.content}"</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Job Applications */}
      {user.applications && user.applications.length > 0 && (
        <div className={styles.dashboardSection}>
          <h2>Job Applications ({user.applications.length})</h2>
          <div className={styles.applicationsList}>
            {user.applications.map((app) => (
              <div key={app.id} className={styles.applicationCard}>
                <div className={styles.applicationInfo}>
                  <h3>{app.jobPosting.title}</h3>
                  <p className={styles.applicationCompany}>{app.jobPosting.company}</p>
                  <p className={styles.applicationLocation}>{app.jobPosting.location} • {app.jobPosting.type}</p>
                </div>
                <div className={styles.applicationStatus}>
                  <span className={`${styles.statusBadge} ${styles[`status-${app.status}`]}`}>
                    {app.status}
                  </span>
                  <p className={styles.applicationDate}>
                    Applied: {new Date(app.appliedDate).toLocaleDateString()}
                  </p>
                  {app.notes && <p className={styles.applicationNotes}>{app.notes}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Application Wizards */}
      {user.wizards && user.wizards.length > 0 && (
        <div className={styles.dashboardSection}>
          <h2>Application Wizards ({user.wizards.length})</h2>
          <div className={styles.wizardsList}>
            {user.wizards.map((wizard) => (
              <div key={wizard.id} className={styles.wizardCard}>
                <div className={styles.wizardInfo}>
                  <h3>{wizard.jobTitle}</h3>
                  <p className={styles.wizardCompany}>{wizard.company}</p>
                </div>
                <div className={styles.wizardStatus}>
                  <span className={`${styles.statusBadge} ${styles[`status-${wizard.status}`]}`}>
                    {wizard.status}
                  </span>
                  <p className={styles.wizardStep}>Step {wizard.currentStep}</p>
                  {wizard.atsScore && (
                    <p className={styles.wizardScore}>ATS Score: {wizard.atsScore}%</p>
                  )}
                  {wizard.trustScore && (
                    <p className={styles.wizardScore}>Trust Score: {wizard.trustScore}%</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
