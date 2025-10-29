"use client";

import styles from "@/styles/Auth.module.css";

type FormErrorSummaryProps = {
  message?: string | null;
  errors?: string[];
};

export default function FormErrorSummary({
  message,
  errors = [],
}: FormErrorSummaryProps) {
  const items = errors.filter(Boolean);
  if (!message && items.length === 0) {
    return null;
  }

  return (
    <div className={styles.errorMessage} role="alert">
      {message && <p>{message}</p>}
      {items.length > 0 && (
        <ul className={styles.errorList}>
          {items.map((err, idx) => (
            <li key={idx}>{err}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
