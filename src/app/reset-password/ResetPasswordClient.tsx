"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import styles from "../../styles/Auth.module.css";

export default function ResetPasswordClient() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params?.get("token");

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    if (password !== confirm) {
      setMessage("Passwords do not match");
      return;
    }

    setLoading(true);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });

    const data = await res.json();
    if (res.ok) {
      setMessage("✅ Password reset successful. Redirecting...");
      setTimeout(() => router.push("/login"), 2000);
    } else {
      setMessage(data.error || "❌ Failed to reset password.");
    }
    setLoading(false);
  };

  return (
    <div className={styles.authPage}>
      <div className={styles.authContainer}>
        <h1 className={styles.authTitle}>Reset Password</h1>
        <p className={styles.authSubtitle}>
          Enter your new password below
        </p>

        <form onSubmit={handleSubmit} className={styles.authForm}>
          {message && <div className={styles.infoMessage}>{message}</div>}

          <input
            type="password"
            placeholder="New password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={styles.formInput}
          />
          <input
            type="password"
            placeholder="Confirm new password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={styles.formInput}
          />

          <button type="submit" disabled={loading} className={styles.primaryButton}>
            {loading ? "Resetting..." : "Reset Password"}
          </button>
        </form>
      </div>
    </div>
  );
}