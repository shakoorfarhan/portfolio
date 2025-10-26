"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { FaDownload, FaEye } from "react-icons/fa";
import styles from "../styles/Portfolio.module.css";
import { FaFilePdf } from "react-icons/fa";
import Modal from "./Modal";

const ResumeSection = ({ resumeKey }: { resumeKey: string | null }) => {
  const [showModal, setShowModal] = useState(false);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);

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
    if (!resumeKey) return;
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

  return (
    <div className={styles.resumeCard}>
      <div className={styles.resumeHeader}>
        <span className={styles.resumeIcon}>
          <FaFilePdf />
        </span>
        <div>
          <h3 className={styles.resumeTitle}>Resume</h3>
          <p className={styles.resumeDescription}>
            ATS-optimised PDF ready for quick sharing with recruiters and applications.
          </p>
        </div>
      </div>

      {resumeKey ? (
        <>
          <div className={styles.resumeMeta}>
            <span className={styles.resumeBadge}>PDF · Updated automatically</span>
            {!resumeUrl && (
              <span className={styles.resumeBadgeMuted}>Generating secure link…</span>
            )}
          </div>

          <div className={styles.resumeActions}>
            <button
              onClick={() => resumeUrl && window.open(resumeUrl, "_blank")}
              className={styles.resumePrimaryButton}
              type="button"
              disabled={!resumeUrl}
            >
              <FaDownload /> Download PDF
            </button>
            <button
              onClick={handlePreview}
              className={styles.resumeSecondaryButton}
              type="button"
              disabled={!resumeUrl}
            >
              <FaEye /> Preview inline
            </button>
          </div>
        </>
      ) : (
        <div className={styles.resumeEmpty}>
          <p>
            No resume has been uploaded yet. Head to your profile to add a default resume
            and unlock AI tailoring across the dashboard.
          </p>
          <Link href="/profile" className={styles.resumeLinkButton}>
            Go to profile
          </Link>
        </div>
      )}

      {showModal && resumeUrl && (
        <Modal
          title="Resume Preview"
          onClose={() => setShowModal(false)}
          hideActions
          variant="wide"
        >
          <iframe
            src={`${resumeUrl}#toolbar=0&navpanes=0&scrollbar=1`}
            title="Resume preview"
            className={styles.resumePreviewFrame}
          />
        </Modal>
      )}
    </div>
  );
};

export default ResumeSection;
