"use client";
export const runtime = "nodejs";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FaClock,
  FaMapMarkerAlt,
  FaBuilding,
  FaCalendarAlt,
  FaCheckCircle,
  FaTimesCircle,
  FaHourglassHalf,
  FaExternalLinkAlt,
  FaEye,
  FaMagic,
  FaFileAlt,
  FaEnvelope,
  FaSpinner
} from "react-icons/fa";
import styles from "../styles/Portfolio.module.css";
const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const REGION_OPTIONS = [
  "Remote",
  "United States",
  "Canada",
  "United Kingdom",
  "Germany",
  "Netherlands",
  "France",
  "Spain",
  "Australia",
  "Singapore",
  "India",
  "Pakistan",
  "United Arab Emirates",
  "Saudi Arabia",
  "Brazil",
  "Mexico",
  "South Africa",
  "Japan",
];

const REGION_KEYWORDS: Array<[string, string]> = [
  ["united states", "United States"],
  ["usa", "United States"],
  ["u.s.", "United States"],
  ["canada", "Canada"],
  ["ontario", "Canada"],
  ["toronto", "Canada"],
  ["united kingdom", "United Kingdom"],
  ["london", "United Kingdom"],
  ["uk", "United Kingdom"],
  ["germany", "Germany"],
  ["berlin", "Germany"],
  ["netherlands", "Netherlands"],
  ["amsterdam", "Netherlands"],
  ["france", "France"],
  ["paris", "France"],
  ["spain", "Spain"],
  ["madrid", "Spain"],
  ["australia", "Australia"],
  ["sydney", "Australia"],
  ["singapore", "Singapore"],
  ["india", "India"],
  ["bangalore", "India"],
  ["pakistan", "Pakistan"],
  ["karachi", "Pakistan"],
  ["united arab emirates", "United Arab Emirates"],
  ["dubai", "United Arab Emirates"],
  ["saudi", "Saudi Arabia"],
  ["riyadh", "Saudi Arabia"],
  ["brazil", "Brazil"],
  ["mexico", "Mexico"],
  ["south africa", "South Africa"],
  ["japan", "Japan"],
  ["tokyo", "Japan"],
];

const normaliseRegion = (value?: string): string => {
  if (!value) return "United States";
  const lower = value.toLowerCase();
  if (lower.includes("remote")) {
    // fall back to detected country if present, otherwise explicit remote
    for (const [keyword, region] of REGION_KEYWORDS) {
      if (lower.includes(keyword)) {
        return region;
      }
    }
    return REGION_OPTIONS[0];
  }
  for (const [keyword, region] of REGION_KEYWORDS) {
    if (lower.includes(keyword)) {
      return region;
    }
  }
  return REGION_OPTIONS[0];
};

const STATUS_LABELS: Record<string, string> = {
  applied: "Applied",
  interviewing: "Interviewing",
  accepted: "Offer received",
  rejected: "Closed",
  apply_clicked: "Ready to apply",
};

const STATUS_COPY: Record<string, { title: string; note?: string }> = {
  applied: {
    title: "Application submitted",
    note: "We're monitoring this thread so you know when a recruiter replies.",
  },
  interviewing: {
    title: "Interviews underway",
    note: "Log your interview notes to keep each stage actionable.",
  },
  accepted: {
    title: "Offer received",
    note: "Congratulations! Update the status once you sign or decline the offer.",
  },
  rejected: {
    title: "Conversation closed",
    note: "Archive the record when you're ready to tidy the pipeline.",
  },
  apply_clicked: {
    title: "Queued to apply",
    note: "Open the card after you submit so we can move it into the Applied column.",
  },
};

const toTitleCase = (value: string) =>
  value
    .split("_")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
    .join(" ");

const formatRelativeTime = (date: Date) => {
  const now = Date.now();
  const diffMs = now - date.getTime();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return "just now";
  const minute = 60 * 1000;
  const hour = minute * 60;
  const day = hour * 24;
  const week = day * 7;
  const month = day * 30;
  const year = day * 365;

  if (diffMs < hour) {
    const minutes = Math.floor(diffMs / minute);
    return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  }

  if (diffMs < day) {
    const hours = Math.floor(diffMs / hour);
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }

  if (diffMs < week) {
    const days = Math.floor(diffMs / day);
    return `${days} day${days === 1 ? "" : "s"} ago`;
  }

  if (diffMs < month) {
    const weeks = Math.floor(diffMs / week);
    return `${weeks} week${weeks === 1 ? "" : "s"} ago`;
  }

  if (diffMs < year) {
    const months = Math.floor(diffMs / month);
    return `${months} month${months === 1 ? "" : "s"} ago`;
  }

  const years = Math.floor(diffMs / year);
  return `${years} year${years === 1 ? "" : "s"} ago`;
};

type CandidateDetails = {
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

interface JobCardProps {
  title: string;
  company: string;
  location?: string;
  type?: string;
  createdAt: string;
  source?: string;
  salary?: string;
  description?: string;
  requirements?: string[];
  status?: string; // e.g. "applied", "apply_clicked"
  url?: string;
  id?: string; // Add job ID for tailored generation
  matchScore?: number;
  improvementTips?: string;
  initialRegion?: string;
  variant?: "default" | "tracker";
  userSkills?: string[];
  personalDetails?: CandidateDetails;
  profileSummary?: string;
}

const JobCard = ({
  title,
  company,
  location,
  type,
  createdAt,
  salary,
  description,
  requirements,
  status,
  url,
  id,
  matchScore,
  improvementTips,
  initialRegion,
  variant = "default",
  userSkills,
  personalDetails,
  profileSummary,
}: JobCardProps) => {
  const [showTailoredOptions, setShowTailoredOptions] = useState(false);
  const [isGeneratingResume, setIsGeneratingResume] = useState(false);
  const [isGeneratingCoverLetter, setIsGeneratingCoverLetter] = useState(false);
  const [isSavingResume, setIsSavingResume] = useState(false);
  const [isSavingCoverLetter, setIsSavingCoverLetter] = useState(false);
  const isTrackerVariant = variant === "tracker";
  const derivedRegion = useMemo(
    () => normaliseRegion(initialRegion || location),
    [initialRegion, location]
  );
  const [selectedRegion, setSelectedRegion] = useState(derivedRegion);
  const [tailoredResume, setTailoredResume] = useState<string | null>(null);
  const [tailoredCoverLetter, setTailoredCoverLetter] = useState<string | null>(null);

  useEffect(() => {
    setSelectedRegion(derivedRegion);
  }, [derivedRegion]);

  const scoreBadgeClass =
    typeof matchScore === "number"
      ? matchScore >= 80
        ? styles.matchStrong
        : matchScore >= 60
          ? styles.matchMedium
          : styles.matchLow
      : "";
  const getStatusColor = (status: string) => {
    switch (status) {
      case "applied": return "#3b82f6";
      case "interviewing": return "#f59e0b";
      case "accepted": return "#10b981";
      case "rejected": return "#ef4444";
      case "apply_clicked": return "#6366f1";
      default: return "#6b7280";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "applied": return <FaHourglassHalf />;
      case "interviewing": return <FaEye />;
      case "accepted": return <FaCheckCircle />;
      case "rejected": return <FaTimesCircle />;
      case "apply_clicked": return <FaCheckCircle />;
      default: return <FaHourglassHalf />;
    }
  };

  // Badge: easy apply vs external job
  const getBadgeText = (status?: string) => {
    if (status === "applied") return "Easy Apply";
    if (status === "apply_clicked") return "External Job";
    return null;
  };

  const badgeText = getBadgeText(status);
  const fallbackStatusLabel = status ? toTitleCase(status) : "";
  const statusReadable = status ? STATUS_LABELS[status] ?? fallbackStatusLabel : "";
  const statusInfo = status
    ? {
      title: STATUS_COPY[status]?.title ?? `Status: ${statusReadable}`,
      note: STATUS_COPY[status]?.note,
    }
    : null;
  const statusDescriptor = status && description ? description : null;
  const createdAtDate = new Date(createdAt);
  const createdAtValid = !Number.isNaN(createdAtDate.getTime());
  const relativeCreated = createdAtValid ? formatRelativeTime(createdAtDate) : null;
  const absoluteCreated = createdAtValid
    ? createdAtDate.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
    : null;
  const timelineCopy = createdAtValid
    ? relativeCreated
      ? `Logged ${relativeCreated}${absoluteCreated ? ` • ${absoluteCreated}` : ""}`
      : `Logged ${absoluteCreated}`
    : null;
  const hexToRgba = (hex: string, alpha: number) => {
    const sanitized = hex.replace("#", "");
    const bigint = parseInt(sanitized, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const jobIdentifier = useMemo(
    () => id || url || `${title}-${company}`,
    [id, url, title, company]
  );
  const visibleRequirements = (requirements || []).slice(0, 3);
  const showRequirements = !isTrackerVariant && visibleRequirements.length > 0;
  const candidateInfo: CandidateDetails = personalDetails ?? {};
  const candidateFirstNameRaw = candidateInfo.firstName?.trim() || "";
  const candidateLastNameRaw = candidateInfo.lastName?.trim() || "";
  const candidatePhone = candidateInfo.phone?.trim?.() || "";
  const candidateLocation = candidateInfo.location?.trim?.() || "";
  const candidateEmail = candidateInfo.email?.trim?.() || "";
  const candidateSummary = profileSummary?.trim?.() || "";
  const candidateHeadline =
    candidateInfo.headline?.trim?.() || candidateSummary;

  const resolvedSkills = Array.isArray(userSkills)
    ? userSkills
        .map((skill) =>
          typeof skill === "string" ? skill.trim() : ""
        )
        .filter(Boolean)
    : [];

  const candidateFullName = [candidateFirstNameRaw, candidateLastNameRaw]
    .filter(Boolean)
    .join(" ");
  const candidateLinks = [
    { label: "LinkedIn", value: candidateInfo.linkedinUrl?.trim?.() },
    { label: "Portfolio", value: candidateInfo.portfolioUrl?.trim?.() },
    { label: "GitHub", value: candidateInfo.githubUrl?.trim?.() },
  ].filter((link) => !!link.value);

  const candidatePayload = {
    firstName: candidateFirstNameRaw || undefined,
    lastName: candidateLastNameRaw || undefined,
    fullName: candidateFullName || undefined,
    email: candidateEmail || undefined,
    phone: candidatePhone || undefined,
    location: candidateLocation || undefined,
    headline: candidateHeadline || undefined,
    summary: candidateSummary || undefined,
    skills: resolvedSkills,
    links: candidateLinks.map((link) => ({ label: link.label, url: link.value! })),
  };

  const persistDocument = useCallback(
    async (docType: "resume" | "cover_letter", content: string) => {
      if (!content) return;
      const setSaving =
        docType === "resume" ? setIsSavingResume : setIsSavingCoverLetter;
      setSaving(true);

      try {
        const response = await fetch("/api/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: docType,
            content,
            jobId: jobIdentifier || undefined,
            jobTitle: title,
            jobCompany: company,
            jobUrl: url,
            format: "text",
            fileName: `${docType}-${slugify(title || "document")}`,
            source: "ai",
          }),
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data?.details ||
            data?.error ||
            `Failed to save ${docType === "resume" ? "resume" : "cover letter"}`
          );
        }

        const fallbackFileName = `${docType}-${slugify(title || "document")}.txt`;
        const savedFileName = data?.document?.fileName || fallbackFileName;

        const notifyHub = () => {
          window.dispatchEvent(new Event("document:created"));
        };

        const triggerBlobDownload = (blob: Blob, name: string) => {
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = name;
          link.rel = "noopener";
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        };

        const triggerUrlDownload = async (href: string, name: string) => {
          try {
            const res = await fetch(href);
            if (!res.ok) {
              throw new Error(`Download failed with status ${res.status}`);
            }
            const blob = await res.blob();
            triggerBlobDownload(blob, name);
          } catch (downloadErr) {
            console.warn("DOCUMENT_DOWNLOAD_STREAM_FALLBACK:", downloadErr);
            const link = document.createElement("a");
            link.href = href;
            link.download = name;
            link.rel = "noopener";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }
        };

        if (data.inline) {
          triggerBlobDownload(
            new Blob([content], {
              type: "text/plain; charset=utf-8",
            }),
            savedFileName
          );
          notifyHub();
          return;
        }

        if (data.downloadUrl) {
          await triggerUrlDownload(data.downloadUrl, savedFileName);
          notifyHub();
          return;
        }

        if (data.document?.id) {
          const viewRes = await fetch("/api/documents/view", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: data.document.id }),
          });
          const viewData = await viewRes.json().catch(() => ({}));
          if (viewRes.ok) {
            if (viewData.inline && typeof viewData.content === "string") {
              triggerBlobDownload(
                new Blob([viewData.content], {
                  type: viewData.contentType || "text/plain; charset=utf-8",
                }),
                savedFileName
              );
              notifyHub();
              return;
            }
            if (viewData.url) {
              await triggerUrlDownload(viewData.url, savedFileName);
              notifyHub();
              return;
            }
          }
        }

        alert(
          "Document saved, but we couldn't fetch a download link. Please check the Documents hub."
        );
        notifyHub();
      } catch (err: any) {
        console.error("DOCUMENT_SAVE_ERROR:", err);
        alert(
          err instanceof Error
            ? err.message
            : "We couldn't save the document. Please try again."
        );
      } finally {
        setSaving(false);
      }
    },
    [company, jobIdentifier, title, url]
  );

  const jobContext = {
    status,
    loggedAt: createdAt,
    matchScore,
    improvementTips,
    location: location || initialRegion || "",
  };

  const generateTailoredResume = async () => {
    setIsGeneratingResume(true);
    try {
      const response = await fetch('/api/ai/generate-tailored-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobPosting: {
            id: id ?? jobIdentifier,
            title,
            company,
            location,
            description,
            requirements
          },
          region: selectedRegion,
          candidate: candidatePayload,
          jobContext
        })
      });

      const data = await response.json();
      if (data.success) {
        setTailoredResume(data.tailoredResume);
      } else {
        alert('Failed to generate tailored resume: ' + data.error);
      }
    } catch (error) {
      console.error('Error generating tailored resume:', error);
      alert('Failed to generate tailored resume');
    } finally {
      setIsGeneratingResume(false);
    }
  };

  const generateTailoredCoverLetter = async () => {
    setIsGeneratingCoverLetter(true);
    try {
      const response = await fetch('/api/ai/generate-tailored-cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobPosting: {
            id: id ?? jobIdentifier,
            title,
            company,
            location,
            description,
            requirements
          },
          region: selectedRegion,
          candidate: candidatePayload,
          jobContext
        })
      });

      const data = await response.json();
      if (data.success) {
        setTailoredCoverLetter(data.tailoredCoverLetter);
      } else {
        alert('Failed to generate tailored cover letter: ' + data.error);
      }
    } catch (error) {
      console.error('Error generating tailored cover letter:', error);
      alert('Failed to generate tailored cover letter');
    } finally {
      setIsGeneratingCoverLetter(false);
    }
  };

  return (
    <div className={`${styles.jobCard} ${isTrackerVariant ? styles.jobCardCompact : ""}`}>
      {/* Header Row */}
      <div className={styles.jobHeader}>
        <div className={styles.jobTitleRow}>
          <h5>{title}</h5>
        </div>

        <div className={styles.jobMeta}>
          <span><FaBuilding /> {company}</span>
          {location && <span><FaMapMarkerAlt /> {location}</span>}
          {type && <span><FaClock /> {type}</span>}
          <span><FaCalendarAlt /> {new Date(createdAt).toLocaleDateString()}</span>
          {salary && <span className={styles.jobSalary}>💰 {salary}</span>}
        </div>
      </div>

      {status ? (
        <div className={styles.jobStatusSummary}>
          <div className={styles.jobStatusHeading}>
            <span className={styles.jobStatusIcon}>{getStatusIcon(status)}</span>
            <div className={styles.jobStatusHeadingText}>
              <p className={styles.jobStatusTitle}>{statusInfo?.title}</p>
              {statusReadable && <span className={styles.jobStatusLabel}>{statusReadable}</span>}
            </div>
              {url && (
            <button
              type="button"
              className={styles.documentJobLink}
              onClick={() => window.open(url, "_blank")}
              style={{ marginLeft: "auto" }}
            >
              View job posting <FaExternalLinkAlt />
            </button>
          )}
          </div>
          <div className={styles.jobStatusMeta}>
            {timelineCopy && <span>{timelineCopy}</span>}
            {statusDescriptor && (
              <span className={styles.jobStatusDescriptor}>{statusDescriptor}</span>
            )}
            {status === "apply_clicked" && (
              <span className={styles.jobStatusHint}>Tap to update once you've submitted.</span>
            )}
          </div>
          {statusInfo?.note && <p className={styles.jobStatusNote}>{statusInfo.note}</p>}
        </div>
        
      ) : (
        <div className={styles.jobDescription}>
          {description
            ? `${description.substring(0, 200)}${description.length > 200 ? "…" : ""}`
            : "No description available."}
        </div>
      )}

      {showRequirements && (
        <div className={styles.jobRequirements}>
          {visibleRequirements.map((req, idx) => (
            <span key={idx} className={styles.requirementTag}>{req}</span>
          ))}
        </div>
      )}

      <div className={styles.jobFooter}>
        {!status ? (
          <>
            <div className={styles.jobActions}>
              {url && (
                <button
                  onClick={() => window.open(url, "_blank")}
                  className={styles.applyButton}
                >
                  Apply Now
                </button>
              )}
              <button
                onClick={() => setShowTailoredOptions(!showTailoredOptions)}
                className={styles.applyButton}
              >
                <FaMagic /> AI Tailor
              </button>
            </div>

            {typeof matchScore === "number" && (
              <div className={styles.jobInsights}>
                <span className={`${styles.matchScoreBadge} ${scoreBadgeClass}`}>
                  🎯 {matchScore}% Match
                </span>
                {improvementTips && (
                  <div className={styles.tooltipContainer}>
                    <span className={styles.improvementHint}>
                      💡 {improvementTips}
                    </span>
                    <div className={styles.tooltipBox}>{improvementTips}</div>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div
            className={styles.appliedStatus}
            style={{
              color: getStatusColor(status || "applied"),
              backgroundColor: hexToRgba(getStatusColor(status || "applied"), 0.15),
            }}
          >
            {getStatusIcon(status || "applied")}
            <span className={styles.statusText}>
              Stage · {statusReadable || fallbackStatusLabel || "Applied"}
            </span>
          </div>
        )}
      </div>

      {/* Tailored Options Panel */}
      {showTailoredOptions && !status && (
        <div className={styles.tailoredOverlay}>
          <div className={styles.tailoredOverlayHeader}>
            <h6>🎯 AI Tailoring Studio</h6>
            <button
              onClick={() => setShowTailoredOptions(false)}
              className={styles.tailoredClose}
              aria-label="Close AI tailoring"
            >
              ✕
            </button>
          </div>

          <div className={styles.tailoredOverlayBody}>
            <p className={styles.tailoredIntro}>
              Choose a region and generate tailored drafts. We reuse your saved profile details behind the
              scenes so you only need to polish the output.
            </p>

            <div className={styles.tailoredFieldGroup}>
              <label htmlFor={`region-${id ?? title}`} className={styles.tailoredLabel}>
                Target region
              </label>
              <select
                id={`region-${id ?? title}`}
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className={styles.tailoredSelect}
              >
                {REGION_OPTIONS.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.tailoredActions}>
              <button
                onClick={generateTailoredResume}
                disabled={isGeneratingResume}
                className={styles.generateButton}
              >
                {isGeneratingResume ? (
                  <>
                    <FaSpinner className={styles.spinning} /> Generating...
                  </>
                ) : (
                  <>
                    <FaFileAlt /> Tailored Resume
                  </>
                )}
              </button>

              <button
                onClick={generateTailoredCoverLetter}
                disabled={isGeneratingCoverLetter}
                className={styles.generateButton}
              >
                {isGeneratingCoverLetter ? (
                  <>
                    <FaSpinner className={styles.spinning} /> Generating...
                  </>
                ) : (
                  <>
                    <FaEnvelope /> Cover Letter
                  </>
                )}
              </button>
            </div>

            {(tailoredResume || tailoredCoverLetter) && (
              <div className={styles.generatedContentStack}>
                {tailoredResume && (
                  <div className={styles.generatedContent}>
                    <h6>📄 Resume Preview</h6>
                    <div className={styles.contentPreview}>
                      {tailoredResume.substring(0, 320)}...
                    </div>
                    <button
                      className={styles.downloadButton}
                      onClick={() => persistDocument("resume", tailoredResume!)}
                      disabled={isSavingResume}
                    >
                      {isSavingResume ? (
                        <>
                          <FaSpinner className={styles.spinning} /> Saving…
                        </>
                      ) : (
                        "Save & Download"
                      )}
                    </button>
                  </div>
                )}

                {tailoredCoverLetter && (
                  <div className={styles.generatedContent}>
                    <h6>✉️ Cover Letter Preview</h6>
                    <div className={styles.contentPreview}>
                      {tailoredCoverLetter.substring(0, 320)}...
                    </div>
                    <button
                      className={styles.downloadButton}
                      onClick={() => persistDocument("cover_letter", tailoredCoverLetter!)}
                      disabled={isSavingCoverLetter}
                    >
                      {isSavingCoverLetter ? (
                        <>
                          <FaSpinner className={styles.spinning} /> Saving…
                        </>
                      ) : (
                        "Save & Download"
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      {badgeText && status && (
        <span
          className={styles.jobBadge}
          style={{
            backgroundColor: hexToRgba(getStatusColor(status), 0.85),
            color: "white",
            boxShadow: `0 12px 25px ${hexToRgba(getStatusColor(status), 0.35)}`,
          }}
        >
          {badgeText}
        </span>
      )}
    </div>
  );
};

export default JobCard;
