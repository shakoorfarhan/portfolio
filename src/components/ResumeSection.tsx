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
        <div style={{ display: "flex", alignItems: "center", gap: "2rem", marginTop: "1.5rem" }}>
          {/* Preview Thumbnail */}
          <a href={resumeUrl} download className={styles.iconLink}>
            <FaDownload size={20} style={{ marginRight: "0.5rem" }} /> Download Resume
          </a>

          {/* Preview Button */}
          <div
            style={{
              width: 80,
              height: 100,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid #eee",
              borderRadius: 8,
              boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
              cursor: "pointer",
            }}
            onClick={handlePreview}
          >
            <FaFilePdf size={36} color="red" />
          </div>
        </div>
      )
      }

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