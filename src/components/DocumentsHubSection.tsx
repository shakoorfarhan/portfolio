"use client";

import { useEffect, useMemo, useState, type ReactElement } from "react";
import {
  FaFileAlt,
  FaFileSignature,
  FaFileUpload,
  FaChevronLeft,
  FaChevronRight,
  FaExternalLinkAlt,
} from "react-icons/fa";
import styles from "../styles/Portfolio.module.css";

type DocumentType = "resume" | "cover_letter" | "upload";

type DocumentAsset = {
  id: string;
  jobId: string | null;
  jobTitle: string | null;
  jobCompany: string | null;
  jobUrl: string | null;
  type: DocumentType;
  fileName: string;
  contentType: string;
  createdAt: string;
  source: string;
};

type DocumentResponse = {
  documents: DocumentAsset[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

const ICONS: Record<DocumentType, ReactElement> = {
  resume: <FaFileAlt />,
  cover_letter: <FaFileSignature />,
  upload: <FaFileUpload />,
};

const LABELS: Record<DocumentType, string> = {
  resume: "Tailored Resume",
  cover_letter: "Cover Letter",
  upload: "Uploaded Document",
};

const PAGE_SIZE = 2;

type Variant = "default" | "compact";

const TYPE_FILTERS: Array<{ label: string; value: "all" | DocumentType }> = [
  { label: "All types", value: "all" },
  { label: "Resumes", value: "resume" },
  { label: "Cover letters", value: "cover_letter" },
  { label: "Uploads", value: "upload" },
];

const RANGE_FILTERS = [
  { label: "All time", value: "all" },
  { label: "Last 24h", value: "24h" },
  { label: "Last 7 days", value: "7d" },
];

export default function DocumentsHubSection({ variant = "default" }: { variant?: Variant }) {
  const [documents, setDocuments] = useState<DocumentAsset[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalDocuments, setTotalDocuments] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<"all" | DocumentType>("all");
  const [rangeFilter, setRangeFilter] = useState<"all" | "24h" | "7d">("all");
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    let isMounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: page.toString(),
          pageSize: PAGE_SIZE.toString(),
        });
        if (typeFilter !== "all") params.set("type", typeFilter);
        if (rangeFilter !== "all") params.set("range", rangeFilter);

        const res = await fetch(`/api/documents?${params.toString()}`);
        const data: DocumentResponse = await res.json();
        if (!res.ok) {
          throw new Error(
            (data as any)?.error ||
              "We couldn't load your documents. Please try again shortly."
          );
        }
        if (!isMounted) return;
        setDocuments(data.documents);
        setTotalPages(data.totalPages || 1);
        setTotalDocuments(data.total ?? data.documents.length);
      } catch (err: any) {
        console.error("DOCUMENTS_FETCH_ERROR:", err);
        if (!isMounted) return;
        setError(
          err instanceof Error
            ? err.message
            : "We couldn't load your documents. Please try again."
        );
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    load();
    return () => {
      isMounted = false;
    };
  }, [page, typeFilter, rangeFilter, refreshToken]);

  useEffect(() => {
    const handler = () => {
      setPage(1);
      setRefreshToken((token) => token + 1);
    };
    window.addEventListener("document:created", handler);
    return () => window.removeEventListener("document:created", handler);
  }, []);

  const handleView = async (id: string) => {
    try {
      const res = await fetch("/api/documents/view", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "We couldn't open that document.");
      }

      if (data.inline && typeof data.content === "string") {
        const blob = new Blob([data.content], {
          type: data.contentType || "text/plain; charset=utf-8",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = data.fileName || "document.txt";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        return;
      }

      if (data.url) {
        window.open(data.url, "_blank");
        return;
      }

      throw new Error("We couldn't open that document.");
    } catch (err: any) {
      console.error("DOCUMENT_VIEW_ERROR:", err);
      alert(
        err instanceof Error
          ? err.message
          : "We couldn't open that document right now."
      );
    }
  };

  const documentSummary = useMemo(() => {
    if (documents.length === 0) return "No documents stored yet.";
    const counts = documents.reduce<Record<DocumentType, number>>(
      (acc, doc) => {
        acc[doc.type] += 1;
        return acc;
      },
      { resume: 0, cover_letter: 0, upload: 0 }
    );
    const visibleSummary = `Showing ${documents.length} of ${totalDocuments} documents`;
    const resumeSummary = counts.resume ? `${counts.resume} tailored resumes` : null;
    const coverSummary = counts.cover_letter ? `${counts.cover_letter} cover letters` : null;
    return [visibleSummary, resumeSummary, coverSummary].filter(Boolean).join(" · ");
  }, [documents, totalDocuments]);

  const compact = variant === "compact";
  const containerClass = `${styles.documentsHub} ${compact ? styles.documentsHubCompact : ""}`.trim();
  const filtersClass = `${styles.documentsFilters} ${compact ? styles.documentsFiltersCompact : ""}`.trim();
  const listClass = `${styles.documentsList} ${compact ? styles.documentsListCompact : ""}`.trim();

  return (
    <div className={containerClass}>
      <div className={styles.documentsHubHeader}>
        <div>
          <h3>Document history</h3>
          <p>{documentSummary}</p>
        </div>
      </div>

      <div className={filtersClass}>
        <div className={styles.documentsFilterGroup}>
          <span>Type</span>
          <div className={styles.filterChipRow}>
            {TYPE_FILTERS.map(({ label, value }) => (
              <button
                key={value}
                type="button"
                className={`${styles.filterChip} ${
                  typeFilter === value ? styles.filterChipActive : ""
                }`}
                onClick={() => {
                  setTypeFilter(value);
                  setPage(1);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.documentsFilterGroup}>
          <span>Created</span>
          <div className={styles.filterChipRow}>
            {RANGE_FILTERS.map(({ label, value }) => (
              <button
                key={value}
                type="button"
                className={`${styles.filterChip} ${
                  rangeFilter === value ? styles.filterChipActive : ""
                }`}
                onClick={() => {
                  setRangeFilter(value as "all" | "24h" | "7d");
                  setPage(1);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className={styles.documentsHubError}>
          {error}
        </div>
      )}

      <div className={styles.documentsListWrapper}>
        <div className={listClass}>
          {loading && documents.length === 0 ? (
            Array.from({ length: Math.min(PAGE_SIZE, 2) }).map((_, idx) => (
              <div
                key={idx}
                className={`${styles.documentCardSkeleton} ${compact ? styles.documentCardSkeletonCompact : ""}`}
              />
            ))
          ) : documents.length === 0 ? (
            <div className={styles.documentsEmptyState}>
              <h4>No documents yet</h4>
              <p>
                Generate a tailored resume or cover letter with the AI studio, or upload
                assets from your profile to see them here.
              </p>
            </div>
          ) : (
            documents.map((doc) => {
              const icon = ICONS[doc.type] ?? <FaFileAlt />;
              const label = LABELS[doc.type] ?? "Document";
              const createdAt = new Date(doc.createdAt);
              const createdText = createdAt.toLocaleString(undefined, {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <article
                  key={doc.id}
                  className={`${styles.documentCard} ${compact ? styles.documentCardCompact : ""}`}
                >
                  <div className={styles.documentCardHeader}>
                    <span className={styles.documentTypeBadge}>
                      {icon} {label}
                    </span>
                    <span className={styles.documentTimestamp}>{createdText}</span>
                  </div>
                  <div className={styles.documentCardBody}>
                    <h4>{doc.fileName}</h4>
                    {(doc.jobTitle || doc.jobCompany) && (
                      <p>
                        {doc.jobTitle && <strong>{doc.jobTitle}</strong>}
                        {doc.jobTitle && doc.jobCompany && " · "}
                        {doc.jobCompany}
                      </p>
                    )}
                    {doc.jobUrl && (
                      <button
                        type="button"
                        className={styles.documentJobLink}
                        onClick={() => window.open(doc.jobUrl!, "_blank")}
                      >
                        View job posting <FaExternalLinkAlt />
                      </button>
                    )}
                  </div>
                  <div className={styles.documentCardActions}>
                    <button
                      type="button"
                      className={styles.documentViewButton}
                      onClick={() => handleView(doc.id)}
                    >
                      Open document
                    </button>
                    <span className={styles.documentMeta}>{doc.source}</span>
                  </div>
                </article>
              );
            })
          )}
        </div>
        {loading && documents.length > 0 && (
          <div className={styles.documentsLoadingOverlay}>
            <span className={styles.documentsLoadingSpinner} />
            Refreshing…
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className={styles.documentsPagination}>
          <button
            type="button"
            onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
            disabled={page <= 1}
          >
            <FaChevronLeft /> Prev
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
            disabled={page >= totalPages}
          >
            Next <FaChevronRight />
          </button>
        </div>
      )}
    </div>
  );
}
