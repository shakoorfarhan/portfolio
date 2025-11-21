"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  FaCheckCircle,
  FaTimesCircle,
  FaHourglassHalf,
  FaEye,
} from "react-icons/fa";
import styles from "../styles/Portfolio.module.css";
import JobCard from "./JobCard";
import Modal from "./Modal";

interface JobPosting {
  id: string;
  title: string;
  company: string;
  location: string;
  type: string;
  description: string;
  requirements: string[];
  createdAt: string;
  salary?: string;
  url?: string;
  source?: string;
  employer?: {
    name: string;
    website?: string;
  };
  hasApplied: boolean;
  applicationStatus?: string;
  applicationId?: string;
}

interface Application {
  id: string;
  status: string;
  appliedDate: string;
  responseDate?: string;
  notes?: string;
  jobPosting: {
    id: string;
    title: string;
    company: string;
    location: string;
    type: string;
  };
}

interface TrackedJob {
  id: string;
  jobTitle: string;
  company: string;
  jobUrl: string;
  status: string; // e.g. "applied", "apply_clicked", "interviewing"
  createdAt: string;
  jobPosting?: {
    location?: string;
  };
}

interface UnifiedApplicationTrackerProps {
  userSkills: string[];
  resumeKey?: string | null;
  personalDetails?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string | null;
    location?: string | null;
    headline?: string | null;
    linkedinUrl?: string | null;
    portfolioUrl?: string | null;
    githubUrl?: string | null;
  };
  profileSummary?: string | null;
  resumeText?: string | null;
}

interface JobCacheEntry {
  jobs: JobPosting[];
  expiresAt: number;
}

const UnifiedApplicationTracker = ({
  userSkills,
  resumeKey,
  personalDetails,
  profileSummary,
  resumeText: cachedResumeText,
}: UnifiedApplicationTrackerProps) => {
  // Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [timeFilter, setTimeFilter] = useState("all");
  const [location, setLocation] = useState("");
  const [jobType, setJobType] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Data states
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [loading, setLoading] = useState(false);

  // UI states
  const [activeTab, setActiveTab] = useState<"search" | "applications">("search");
  const [applying, setApplying] = useState<string | null>(null);
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [notes, setNotes] = useState("");
  const [showApplicationModal, setShowApplicationModal] = useState(false);
  const [editingApplication, setEditingApplication] = useState<Application | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);

  // Tracked jobs
  const [trackedJobs, setTrackedJobs] = useState<TrackedJob[]>([]);
  const [pendingExternalJobs, setPendingExternalJobs] = useState<TrackedJob[]>([]);
  const [showExternalModal, setShowExternalModal] = useState(false);
  const [activeExternalJob, setActiveExternalJob] = useState<TrackedJob | null>(null);

  // Pagination
  const [searchPage, setSearchPage] = useState(1);
  const [appPage, setAppPage] = useState(1);
  const itemsPerPage = 5;

  // Filters
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");

  const [matchScores, setMatchScores] = useState<
    Record<string, { score: number; improvement?: string }>
  >({});
  const [resumeTextValue, setResumeTextValue] = useState<string | null>(cachedResumeText ?? null);
  const jobsCacheRef = useRef<Record<string, JobCacheEntry>>({});
  const JOB_CACHE_TTL_MS = 1000 * 60 * 5;

  useEffect(() => {
    let cancelled = false;

    const primeResumeText = async () => {
      if (cachedResumeText) {
        setResumeTextValue(cachedResumeText);
        return;
      }
      if (!resumeKey) {
        setResumeTextValue(null);
        return;
      }
      try {
        const res = await fetch("/api/resume/text", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: resumeKey }),
        });
        if (!res.ok) {
          console.warn("RESUME_TEXT_FETCH_NON_200", res.status);
          if (!cancelled) setResumeTextValue(null);
          return;
        }
        const data = await res.json().catch(() => null);
        const text = typeof data?.text === "string" ? data.text : null;
        if (!cancelled && text) {
          setResumeTextValue(text);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to extract resume text:", err);
          setResumeTextValue(null);
        }
      }
    };

    primeResumeText();
    return () => {
      cancelled = true;
    };
  }, [cachedResumeText, resumeKey]);

  // Reset pagination on filter change
  useEffect(() => {
    setAppPage(1);
  }, [filterType, filterStatus, filterStartDate, filterEndDate]);

  // Load applications on mount
  useEffect(() => {
    loadApplications();
  }, []);

  useEffect(() => {
    const external = trackedJobs.filter((job) => job.status === "apply_clicked");
    setPendingExternalJobs(external);
  }, [trackedJobs]);

  // Refresh every 30s
  useEffect(() => {
    const interval = setInterval(loadApplications, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadApplications = async () => {
    try {
      const res = await fetch("/api/dashboard");
      if (res.ok) {
        const data = await res.json();
        setTrackedJobs(data.user.trackedJobs || []);
      } else {
        console.warn("LOAD_APPLICATIONS_NON_200", res.status);
        setTrackedJobs([]);
      }
    } catch (err) {
      console.error("Failed to load applications:", err);
      setTrackedJobs([]);
    }
  };

  const searchJobs = async () => {
    const params = new URLSearchParams({
      q: searchQuery,
      time: timeFilter,
      location,
      type: jobType,
    });
    if (timeFilter === "custom") {
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);
    }
    params.append("page", searchPage.toString());

    // prune expired cache entries
    const now = Date.now();
    Object.entries(jobsCacheRef.current).forEach(([key, entry]) => {
      if (entry.expiresAt <= now) {
        delete jobsCacheRef.current[key];
      }
    });

    const cacheKey = params.toString();
    const cached = jobsCacheRef.current[cacheKey];
    if (cached && cached.expiresAt > now) {
      setJobs(cached.jobs);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/search?${params}`);
      if (res.ok) {
        const data = await res.json();
        const jobResults = data.jobs || [];
        setJobs(jobResults);
        jobsCacheRef.current[cacheKey] = {
          jobs: jobResults,
          expiresAt: Date.now() + JOB_CACHE_TTL_MS,
        };
      }
    } catch (err) {
      console.error("Job search failed:", err);
    } finally {
      setLoading(false);
    }
  };

  /** -----------------------------
   * Compute Match Scores in Parallel
   * ----------------------------- */
  useEffect(() => {
    async function computeMatchScores() {
      if (!resumeTextValue || !userSkills.length || jobs.length === 0) return;

      const newScores: Record<string, { score: number; improvement?: string }> = {};
      let res: Response | null = null;
      await Promise.all(
        jobs.map(async (job) => {
          try {
            for (let attempt = 0; attempt < 3; attempt++) {

              res = await fetch("/api/match-score", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                jobDescription: job.description,
                jobSkills: job.requirements,
                userSkills,
                resumeText: resumeTextValue,
              }),
            });
             if (res.status === 429) await new Promise(r => setTimeout(r, 2 ** attempt * 5000));
  else break;
}
            const data = await res?.json();
            if (typeof data.matchScore === "number") {
              newScores[job.id] = {
                score: data.matchScore,
                improvement: data.improvementTips || "",
              };
            }
          } catch (err) {
            console.error("Failed to calculate match score:", err);
          }
        })
      );

      setMatchScores(newScores);
    }

    computeMatchScores();
  }, [jobs, resumeTextValue, userSkills]);


  // ---- FILTERED JOBS ----
  const filteredTrackedJobs = [...trackedJobs]
    .filter((job) => {
      if (filterType === "easy" && job.status !== "applied") return false;
      if (filterType === "external" && job.status !== "apply_clicked") return false;
      return true;
    })
    .filter((job) => {
      if (filterStatus !== "all" && job.status !== filterStatus) return false;
      return true;
    })
    .filter((job) => {
      if (filterStartDate && new Date(job.createdAt) < new Date(filterStartDate)) return false;
      if (filterEndDate && new Date(job.createdAt) > new Date(filterEndDate)) return false;
      return true;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // ---- UI ----
  return (
    <section id="application-tracker" className={styles.section}>
      <div className={styles.container}>
        <h2 className={styles.sectionTitle}>🚀 Job Application Center</h2>

        {/* Tabs */}
        <div className={styles.tabNavigation}>
          <button
            className={`${styles.tabButton} ${activeTab === "search" ? styles.activeTab : ""}`}
            onClick={() => setActiveTab("search")}
          >
            Search Jobs
          </button>
          <button
            className={`${styles.tabButton} ${activeTab === "applications" ? styles.activeTab : ""}`}
            onClick={() => setActiveTab("applications")}
          >
            My Applications ({trackedJobs.length})
          </button>
        </div>

        {/* ---- SEARCH TAB ---- */}
        {activeTab === "search" && (
          <div className={styles.jobSearchSection}>
            <div className={styles.searchFilters}>
              <input
                type="text"
                placeholder="Job title or company..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={styles.searchInput}
              />

              <input
                type="text"
                placeholder="Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className={styles.searchInput}
              />

              {/* restored time filter */}
              <select
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value)}
                className={styles.searchSelect}
              >
                <option value="all">All Time</option>
                <option value="last_24h">Last 24 Hours</option>
                <option value="last_week">Last 7 Days</option>
                <option value="last_month">Last 30 Days</option>
                <option value="custom">Custom Range</option>
              </select>

              {timeFilter === "custom" && (
                <div className={styles.dateRange}>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className={styles.dateInput}
                  />
                  <span>to</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={styles.dateInput}
                  />
                </div>
              )}

              <button
                onClick={searchJobs}
                disabled={loading}
                className={styles.searchButton}
              >
                {loading ? "Searching..." : "Search"}
              </button>
            </div>

            {jobs.length > 0 && (
              <div className={styles.jobsGrid}>
            {jobs.map((job) => (
              <JobCard
                key={job.id || job.title} // fallback for safety
                {...job}
                initialRegion={location}
                matchScore={matchScores[job.id]?.score}
                improvementTips={matchScores[job.id]?.improvement}
                userSkills={userSkills}
                personalDetails={personalDetails}
                profileSummary={profileSummary ?? undefined}
              />
            ))}

                <div className={styles.paginationControls}>
                  <button
                    disabled={searchPage === 1}
                    onClick={() => setSearchPage(searchPage - 1)}
                    className={styles.pageButton}
                  >
                    ← Prev
                  </button>
                  <span>
                    Page {searchPage} of {Math.ceil(jobs.length / itemsPerPage) || 1}
                  </span>
                  <button
                    disabled={searchPage === Math.ceil(jobs.length / itemsPerPage)}
                    onClick={() => setSearchPage(searchPage + 1)}
                    className={styles.pageButton}
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ---- APPLICATIONS TAB ---- */}
        {activeTab === "applications" && (
          <div className={styles.applicationsSection}>
            {/* External jobs alert bar */}
            {pendingExternalJobs.length > 0 && (
              <div className={styles.externalAlert}>
                You have {pendingExternalJobs.length} external job applications that need status updates.
              </div>
            )}

            {/* Header row */}
            <div className={styles.applicationsHeader}>
              <h3>
                Your Applications ({filteredTrackedJobs.length}
                {trackedJobs.length !== filteredTrackedJobs.length
                  ? ` of ${trackedJobs.length}`
                  : ""})
              </h3>
              <button onClick={loadApplications} className={styles.refreshButton}>
                Refresh
              </button>
            </div>

            {/* Filters */}
            <div className={styles.filterBar}>
              <div className={styles.filterGroup}>
                <label>Type:</label>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className={styles.searchSelect}
                >
                  <option value="all">All</option>
                  <option value="easy">Easy Apply</option>
                  <option value="external">External Job</option>
                </select>
              </div>

              <div className={styles.filterGroup}>
                <label>Status:</label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className={styles.searchSelect}
                >
                  <option value="all">All</option>
                  <option value="applied">Applied</option>
                  <option value="interviewing">Interviewing</option>
                  <option value="accepted">Accepted</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div className={styles.filterGroup}>
                <label>Date:</label>
                <div className={styles.dateRange}>
                  <input
                    type="date"
                    value={filterStartDate}
                    onChange={(e) => setFilterStartDate(e.target.value)}
                    className={styles.dateInput}
                  />
                  <span>to</span>
                  <input
                    type="date"
                    value={filterEndDate}
                    onChange={(e) => setFilterEndDate(e.target.value)}
                    className={styles.dateInput}
                  />
                </div>
              </div>
            </div>

            {/* Filtered + Paginated Job List */}
            <div className={styles.jobList}>
              {filteredTrackedJobs.length > 0 ? (
                filteredTrackedJobs
                  .slice((appPage - 1) * itemsPerPage, appPage * itemsPerPage)
                  .map((job) => (
                    <div
                      key={job.id}
                      className={styles.jobCardWrapper}
                      onClick={() => {
                        if (job.status === "apply_clicked") {
                          setActiveExternalJob(job);
                          setShowExternalModal(true);
                        }
                      }}
                    >
                      <JobCard
                        title={job.jobTitle}
                        company={job.company}
                        location={job.jobPosting?.location}
                        createdAt={job.createdAt}
                        url={job.jobUrl}
                        status={job.status}
                        description={
                          job.status === "applied"
                            ? "Easy Apply"
                            : job.status === "apply_clicked"
                              ? "External Job"
                              : job.status === "interviewing"
                                ? "In Interview Process"
                                : ""
                        }
                        initialRegion={job.jobPosting?.location}
                        variant="tracker"
                        userSkills={userSkills}
                        personalDetails={personalDetails}
                        profileSummary={profileSummary ?? undefined}
                      />
                    </div>
                  ))
              ) : (
                <p style={{ textAlign: "center", marginTop: "1rem", color: "#888" }}>
                  No applications found for the selected filters.
                </p>
              )}

              {/* Pagination */}
              {filteredTrackedJobs.length > 0 && (
                <div className={styles.paginationControls}>
                  <button
                    disabled={appPage === 1}
                    onClick={() => setAppPage(appPage - 1)}
                    className={styles.pageButton}
                  >
                    ← Previous
                  </button>
                  <span>
                    Page {appPage} of {Math.ceil(filteredTrackedJobs.length / itemsPerPage) || 1}
                  </span>
                  <button
                    disabled={appPage === Math.ceil(filteredTrackedJobs.length / itemsPerPage)}
                    onClick={() => setAppPage(appPage + 1)}
                    className={styles.pageButton}
                  >
                    Next →
                  </button>
                </div>
              )}


            </div>
          </div>
        )}

      </div>
      {showExternalModal && activeExternalJob && (
        <Modal
          title="Update External Job"
          onClose={() => {
            setShowExternalModal(false);
            setActiveExternalJob(null);
          }}
          hideActions
          variant="narrow"
        >
          <div className={styles.modalStack}>
            <div className={styles.modalSummaryBox}>
              <h4>{activeExternalJob.jobTitle}</h4>
              <p>{activeExternalJob.company}</p>
            </div>

            <label htmlFor="statusSelect" className={styles.modalLabel}>
              Status
            </label>
            <select
              id="statusSelect"
              value={activeExternalJob.status || "apply_clicked"}
              onChange={(e) =>
                setActiveExternalJob({
                  ...activeExternalJob,
                  status: e.target.value,
                })
              }
              className={styles.modalSelect}
            >
              <option value="applied">Applied</option>
              <option value="interviewing">Interviewing</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
            </select>

            <div className={styles.modalActionRow}>
              <button
                className={styles.secondaryButton}
                type="button"
                onClick={() => {
                  setShowExternalModal(false);
                  setActiveExternalJob(null);
                }}
              >
                Cancel
              </button>
              <button
                className={styles.primaryButton}
                type="button"
                onClick={async () => {
                  try {
                    await fetch("/api/job-status/update", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        jobId: activeExternalJob.id,
                        status: activeExternalJob.status,
                      }),
                    });
                    setShowExternalModal(false);
                    setActiveExternalJob(null);
                    setTimeout(loadApplications, 1500);
                  } catch (err) {
                    console.error("Failed to update external job:", err);
                  }
                }}
              >
                Save Status
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
};

export default UnifiedApplicationTracker;
