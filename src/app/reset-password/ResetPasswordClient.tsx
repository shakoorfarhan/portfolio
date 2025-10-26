"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FaLock, FaEye, FaEyeSlash, FaRocket } from "react-icons/fa";
import styles from "../../styles/Auth.module.css";

type FeedbackState = {
  type: "success" | "error";
  text: string;
};

export default function ResetPasswordClient() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params?.get("token");

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (password !== confirm) {
      setFeedback({
        type: "error",
        text: "Passwords do not match. Try again.",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();

      if (res.ok) {
        setFeedback({
          type: "success",
          text: "Password reset successful. Redirecting you to sign in...",
        });
        setTimeout(() => router.push("/login"), 2000);
      } else {
        setFeedback({
          type: "error",
          text: data.error || "We couldn't reset your password. Please try again.",
        });
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: "Unexpected error. Please try again shortly.",
      });
    } finally {
      setLoading(false);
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
            <h1 className={styles.authTitle}>Reset your password</h1>
            <p className={styles.authSubtitle}>
              Pick a strong, unique password to keep your search data secure.
            </p>
          </div>

          <form onSubmit={handleSubmit} className={styles.authForm}>
            {feedback && (
              <div
                className={
                  feedback.type === "success"
                    ? styles.successMessage
                    : styles.errorMessage
                }
              >
                {feedback.text}
              </div>
            )}

            <div className={styles.formGroup}>
              <label htmlFor="password" className={styles.formLabel}>
                <span className={styles.formLabelIcon}>
                  <FaLock />
                </span>
                New password
              </label>
              <div className={styles.passwordWrapper}>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={styles.formInput}
                  placeholder="Create a new password"
                  required
                />
                <button
                  type="button"
                  className={styles.togglePassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="confirm" className={styles.formLabel}>
                <span className={styles.formLabelIcon}>
                  <FaLock />
                </span>
                Confirm password
              </label>
              <div className={styles.passwordWrapper}>
                <input
                  id="confirm"
                  type={showConfirm ? "text" : "password"}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className={styles.formInput}
                  placeholder="Confirm your password"
                  required
                />
                <button
                  type="button"
                  className={styles.togglePassword}
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? "Hide password confirmation" : "Show password confirmation"}
                >
                  {showConfirm ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={styles.primaryButton}
            >
              {loading ? "Resetting..." : "Reset password"}
            </button>
          </form>

          <div className={styles.authFooter}>
            <p>
              Changed your mind?{" "}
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
