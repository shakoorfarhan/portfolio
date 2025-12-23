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
  const [loadingUrl, setLoadingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  // Fetch signed URL whenever resumeKey changes
  useEffect(() => {
    const fetchUrl = async () => {
      if (!resumeKey) return;
      await loadResumeUrl();
    };
    fetchUrl();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeKey]);

  const loadResumeUrl = async () => {
    if (!resumeKey) return null;
    setLoadingUrl(true);
    setUrlError(null);
    try {
      const res = await fetch("/api/resume/view", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: resumeKey }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.error || "Unable to fetch resume link");
      }
      const data = await res.json();
      if (data.url) {
        setResumeUrl(data.url);
        return data.url as string;
      }
      throw new Error("No preview URL returned");
    } catch (err) {
      setUrlError(err instanceof Error ? err.message : "Failed to load resume link");
      return null;
    } finally {
      setLoadingUrl(false);
    }
  };

  const handlePreview = async () => {
    if (!resumeKey) return;
    const url = await loadResumeUrl();
    if (url) setShowModal(true);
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
            The same resume you uploaded—ready to download or preview before sharing.
          </p>
        </div>
      </div>

      {resumeKey ? (
        <>
          <div className={styles.resumeMeta}>
            <span className={styles.resumeBadge}>PDF · Uploaded by you</span>
            {!resumeUrl && (
              <span className={styles.resumeBadgeMuted}>Preparing secure link…</span>
            )}
            {urlError && <span className={styles.resumeBadgeMuted}>{urlError}</span>}
          </div>

          <div className={styles.resumeActions}>
            <button
              onClick={async () => {
                const url = resumeUrl || (await loadResumeUrl());
                if (url) window.open(url, "_blank");
              }}
              className={styles.resumePrimaryButton}
              type="button"
              disabled={!resumeKey || loadingUrl}
            >
              <FaDownload /> {loadingUrl ? "Fetching..." : "Download PDF"}
            </button>
            <button
              onClick={handlePreview}
              className={styles.resumeSecondaryButton}
              type="button"
              disabled={!resumeKey || loadingUrl}
            >
              <FaEye /> {loadingUrl ? "Loading…" : "Preview inline"}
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
