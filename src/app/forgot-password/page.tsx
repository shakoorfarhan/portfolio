"use client";

import { useState } from "react";
import Link from "next/link";
import { FaEnvelope, FaRocket } from "react-icons/fa";
import styles from "@/styles/Auth.module.css";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    setLoading(false);

    if (res.ok) {
      setMessage(
        "If that email exists, a password reset link is on the way. Check your inbox in the next few minutes."
      );
    } else {
      setError("Something went wrong. Please try again.");
    }
  };

  return (
    <div className={styles.authPage}>
      <div className={`${styles.authShell} ${styles.authShellCompact}`}>
        <div className={styles.authContainer}>
          <div className={`${styles.authHeader} ${styles.authHeaderLeft}`}>
            <div className={styles.authLogo}>
              <FaRocket className={styles.authLogoIcon} />
              JobFlow
            </div>
            <h1 className={styles.authTitle}>Forgot your password?</h1>
            <p className={styles.authSubtitle}>
              Enter the email you use with JobFlow and we&apos;ll send a secure reset link.
            </p>
          </div>

          <form onSubmit={handleSubmit} className={styles.authForm}>
            <div className={styles.formGroup}>
              <label htmlFor="email" className={styles.formLabel}>
                <span className={styles.formLabelIcon}>
                  <FaEnvelope />
                </span>
                Email address
              </label>
              <input
                id="email"
                type="email"
                className={styles.formInput}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className={styles.primaryButton}
              disabled={loading}
            >
              {loading ? "Sending..." : "Send reset link"}
            </button>

            {message && <div className={styles.successMessage}>{message}</div>}
            {error && <div className={styles.errorMessage}>{error}</div>}
          </form>

          <div className={styles.authFooter}>
            <p>
              Remembered your password?{" "}
              <Link href="/login" className={styles.authLink}>
                Back to sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
