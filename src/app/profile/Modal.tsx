// Modal.tsx
"use client";

import { ReactNode } from "react";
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
    hideActions = false
}: ModalProps) {
    return (
        <div className={styles.modalOverlay}>
            <div className={styles.modalContent}>
                <button className={styles.closeModal} onClick={onClose}>✕</button>
                <h3 className={styles.modalTitle}>{title}</h3>

                <div className={styles.modalForm}>{children}</div>

                {!hideActions &&
                    <div className={styles.modalActions}>
                        <button onClick={onClose} className={styles.secondaryButton}>Cancel</button>
                        <button onClick={onSubmit} className={styles.primaryButton}>{submitText}</button>
                    </div>
                }

            </div>
        </div>
    );
}