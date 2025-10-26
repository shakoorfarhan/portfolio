"use client";
export const runtime = "nodejs";
import React, { useState } from "react";
import {
  FaClock,
  FaMapMarkerAlt,
  FaBuilding,
  FaCalendarAlt,
  FaCheckCircle,
  FaTimesCircle,
  FaHourglassHalf,
  FaEye,
  FaMagic,
  FaFileAlt,
  FaEnvelope,
  FaSpinner
} from "react-icons/fa";
import styles from "../styles/Portfolio.module.css";
function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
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
  improvementTips
}: JobCardProps) => {
  const [showTailoredOptions, setShowTailoredOptions] = useState(false);
  const [isGeneratingResume, setIsGeneratingResume] = useState(false);
  const [isGeneratingCoverLetter, setIsGeneratingCoverLetter] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState("US");
  const [tailoredResume, setTailoredResume] = useState<string | null>(null);
  const [tailoredCoverLetter, setTailoredCoverLetter] = useState<string | null>(null);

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
  const hexToRgba = (hex: string, alpha: number) => {
    const sanitized = hex.replace("#", "");
    const bigint = parseInt(sanitized, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const generateTailoredResume = async () => {
    if (!id) return;

    setIsGeneratingResume(true);
    try {
      const response = await fetch('/api/ai/generate-tailored-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobPosting: {
            id,
            title,
            company,
            location,
            description,
            requirements
          },
          region: selectedRegion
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
    if (!id) return;

    setIsGeneratingCoverLetter(true);
    try {
      const response = await fetch('/api/ai/generate-tailored-cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobPosting: {
            id,
            title,
            company,
            location,
            description,
            requirements
          },
          region: selectedRegion,
          personalInfo: {
            firstName: 'Your',
            lastName: 'Name',
            email: 'your.email@example.com',
            phone: 'Your Phone',
            location: 'Your Location',
            linkedinUrl: 'Your LinkedIn',
            portfolioUrl: 'Your Portfolio',
            githubUrl: 'Your GitHub'
          }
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
    <div className={styles.jobCard}>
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

      <div className={styles.jobDescription}>
        {description
          ? description.substring(0, 200) + "..."
          : "No description available."}
      </div>

      <div className={styles.jobRequirements}>
        {(requirements || []).slice(0, 3).map((req, idx) => (
          <span key={idx} className={styles.requirementTag}>{req}</span>
        ))}
      </div>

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
              {status === "applied" && "Applied"}
              {status === "interviewing" && "Interviewing"}
              {status === "accepted" && "Accepted"}
              {status === "rejected" && "Rejected"}
              {status === "apply_clicked" && "External Job"}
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
              Generate role-specific resumes and cover letters using your existing experience.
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
                <option value="US">United States</option>
                <option value="Canada">Canada</option>
                <option value="UK">United Kingdom</option>
                <option value="Australia">Australia</option>
                <option value="Germany">Germany</option>
                <option value="Netherlands">Netherlands</option>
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
                      onClick={() => downloadTextFile("Tailored_Resume.txt", tailoredResume!)}
                    >
                      Download Resume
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
                      onClick={() => downloadTextFile("Tailored_Cover_Letter.txt", tailoredCoverLetter!)}
                    >
                      Download Cover Letter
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
