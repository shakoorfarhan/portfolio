"use client";

import React from "react";
import {
  FaClock,
  FaMapMarkerAlt,
  FaBuilding,
  FaCalendarAlt,
  FaCheckCircle,
  FaTimesCircle,
  FaHourglassHalf,
  FaEye
} from "react-icons/fa";
import styles from "../styles/Portfolio.module.css";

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
}: JobCardProps) => {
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

      <div className={styles.jobActions}>
        {!status ? (
          url && (
            <button
              onClick={() => window.open(url, "_blank")}
              className={styles.applyButton}
            >
              Apply Now
            </button>
          )
        ) : (
          <div className={styles.appliedStatus}>
            {getStatusIcon(status || "applied")}{" "}
            <span
              className={styles.statusText}
              style={{ color: getStatusColor(status || "applied"), marginLeft: "4px" }}
            >
              {status === "applied" && "Applied"}
              {status === "interviewing" && "Interviewing"}
              {status === "accepted" && "Accepted"}
              {status === "rejected" && "Rejected"}
              {status === "apply_clicked" && "External Job"}
            </span>
          </div>
        )}
      </div>
      {badgeText && (
        <span
          className={styles.jobBadge}
          style={{
            backgroundColor: getStatusColor(status!),
            color: "white",
            padding: "4px 10px",
            borderRadius: "6px",
            fontSize: "0.75rem",
            position: "absolute",
            bottom: "12px",
            right: "12px",
            boxShadow: "0 2px 4px rgba(0,0,0,0.15)",
          }}
        >
          {badgeText}
        </span>
      )}
    </div>
  );
};

export default JobCard;