"use client";

import { ReactNode, MouseEvent } from "react";
import styles from "../../styles/Portfolio.module.css";

interface ModalProps {
  title: string;
  children: ReactNode;
  onClose: () => void;
  onSubmit?: () => void;
  submitText?: string;
  hideActions?: boolean;
}

export default function Modal({
  title,
  children,
  onClose,
  onSubmit,
  submitText = "Save",
  hideActions = false,
}: ModalProps) {
  // Close modal only if click is outside modal content
  const handleOverlayClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={handleOverlayClick}>
      <div className={styles.modalContent}>
        <button className={styles.closeModal} onClick={onClose}>
          ✕
        </button>
        <h3 className={styles.modalTitle}>{title}</h3>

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
    </div>
  );
}