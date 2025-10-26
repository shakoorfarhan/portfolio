"use client";

import { ReactNode, MouseEvent, useEffect, useState } from "react";
import ReactDOM from "react-dom";
import styles from "../../styles/Portfolio.module.css";

interface ModalProps {
  title: string;
  children: ReactNode;
  onClose: () => void;
  onSubmit?: () => void;
  submitText?: string;
  hideActions?: boolean;
  variant?: "default" | "wide" | "narrow";
}

export default function Modal({
  title,
  children,
  onClose,
  onSubmit,
  submitText = "Save",
  hideActions = false,
  variant = "default",
}: ModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  if (!mounted || typeof document === "undefined") {
    return null;
  }

  // Close modal only if click is outside modal content
  const handleOverlayClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const modalClass = [
    styles.modalContent,
    variant === "wide" ? styles.modalContentWide : "",
    variant === "narrow" ? styles.modalContentNarrow : "",
  ]
    .filter(Boolean)
    .join(" ");

  return ReactDOM.createPortal(
    <div className={styles.modalOverlay} onClick={handleOverlayClick}>
      <div className={modalClass} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button className={styles.closeModal} onClick={onClose} aria-label="Close dialog">
          ✕
        </button>
        <div className={styles.modalHeader}>
          <h3 id="modal-title" className={styles.modalTitle}>
            {title}
          </h3>
        </div>

        <div className={styles.modalForm}>{children}</div>

        {!hideActions && (
          <div className={styles.modalActions}>
            <button
              onClick={onClose}
              className={styles.secondaryButton}
              type="button"
            >
              Cancel
            </button>
            <button
              onClick={onSubmit}
              className={styles.primaryButton}
              type="button"
            >
              {submitText}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
