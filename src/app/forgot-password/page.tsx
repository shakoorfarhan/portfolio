"use client";

import { useState } from "react";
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
        "If that email exists, a password reset link has been sent. Please check your inbox."
      );
    } else {
      setError("Something went wrong. Please try again.");
    }
  };

  return (
    <div className={styles.authPage}>
      <div className={styles.authContainer}>
        <h1 className={styles.authTitle}>Forgot Password</h1>
        <p className={styles.authSubtitle}>
          Enter your email and we’ll send you a link to reset your password.
        </p>

        <form onSubmit={handleSubmit} className={styles.authForm}>
          <input
            type="email"
            className={styles.formInput}
            placeholder="Your email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
           style={{ padding: "1rem 1rem" }}
          />

          <button
            type="submit"
            className={styles.primaryButton}
            disabled={loading}
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>

          {message && <p className={styles.successMsg}>{message}</p>}
          {error && <p className={styles.fieldError}>{error}</p>}
        </form>
      </div>
    </div>
  );
}