"use client";

import React, { useState, useRef, useEffect } from "react";
import { FaDownload, FaEye } from "react-icons/fa";
import styles from "../styles/Portfolio.module.css";
import { FaFilePdf } from "react-icons/fa";

const ResumeSection = ({ resumeKey }: { resumeKey: string | null }) => {
  const [showModal, setShowModal] = useState(false);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const bustedUrl = `${resumeUrl}${resumeUrl?.includes("?") ? "&" : "?"}`;
  // Fetch signed URL whenever resumeKey changes
  useEffect(() => {
    async function fetchUrl() {
      if (!resumeKey) return;
      const res = await fetch("/api/resume/view", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: resumeKey }),
      });
      const data = await res.json();
      if (data.url) setResumeUrl(data.url);
    }
    fetchUrl();
  }, [resumeKey]);

  const handlePreview = async () => {
    const res = await fetch("/api/resume/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: resumeKey }),
    });
    const data = await res.json();
    if (data.url) {
      setResumeUrl(data.url); // fresh URL each time
      setShowModal(true);
    }
  };

  // Close modal when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        setShowModal(false);
      }
    }
    if (showModal) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showModal]);

  if (!resumeKey) {
    return <p>No resume uploaded yet.</p>;
  }

  return (
    <section id="resume" className={styles.section}>
      <h2 className={styles.sectionTitle}>Resume</h2>
      <p>My professional resume with ATS-optimized formatting and modern design.</p>

      {resumeUrl && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "1rem",
            marginTop: "1.25rem",
          }}
        >
          {/* Download Button */}
          <button
            onClick={() => window.open(resumeUrl, "_blank")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              background: "#f1f5f9",
              color: "#1e293b",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              padding: "0.6rem 1rem",
              fontWeight: 500,
              fontSize: "0.95rem",
              cursor: "pointer",
              transition: "background 0.2s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#e2e8f0")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "#f1f5f9")}
          >
            <FaDownload size={16} />
            Download
          </button>

          {/* Preview Button */}
          <button
            onClick={handlePreview}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              background: "#fef2f2",
              color: "#b91c1c",
              border: "1px solid #fca5a5",
              borderRadius: "8px",
              padding: "0.6rem 1rem",
              fontWeight: 500,
              fontSize: "0.95rem",
              cursor: "pointer",
              transition: "background 0.2s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#fee2e2")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "#fef2f2")}
          >
            <FaEye size={16} />
            Preview
          </button>
        </div>
      )}

      {/* Modal Preview */}
      {
        showModal && resumeUrl && (
          <div className={styles.modalOverlay}>
            <div className={styles.modalContent} ref={modalRef}>
              <embed
                src={`${resumeUrl}#toolbar=0&navpanes=0&scrollbar=1`}
                type="application/pdf"
                width="100%"
                height="600px"
              />
            </div>
          </div>
        )
      }
    </section >
  );
};

export default ResumeSection;