"use client";
import { useState } from "react";
import Link from "next/link";
import styles from "../../styles/Portfolio.module.css";

export default function RegisterPage() {
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const payload = {
      name: String(fd.get("name") || ""),
      email: String(fd.get("email") || ""),
      password: String(fd.get("password") || ""),
    };

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const ct = res.headers.get("content-type") || "";
      const data = ct.includes("application/json") ? await res.json().catch(() => null) : null;

      if (!res.ok) {
        const msg =
          data?.error ||
          data?.message ||
          (ct.startsWith("text/") ? await res.text().catch(() => "") : "") ||
          "Registration failed";
        alert(msg);
        return;
      }

      if (res.ok) {
        window.location.href = "/profile";  // go to profile setup, not dashboard
      }    } catch (err) {
      console.error(err);
      alert("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.authContainer}>
      <div className={styles.authCard}>
        <h1 className={styles.authTitle}>Create your account</h1>
        <p className={styles.authSubtitle}>Join and access your dashboard</p>

        <form onSubmit={onSubmit} className={styles.authForm} autoComplete="off">
          <label className={styles.label}>
            <span className={styles.labelText}>Full name</span>
            <input name="name" placeholder="Jane Doe" className={styles.input} required />
          </label>

          <label className={styles.label}>
            <span className={styles.labelText}>Email</span>
            <input name="email" type="email" placeholder="you@example.com" className={styles.input} required />
          </label>

          <label className={styles.label}>
            <span className={styles.labelText}>Password</span>
            <input
              name="password"
              type="password"
              placeholder="At least 8 characters"
              className={styles.input}
              required
              minLength={8}
            />
          </label>

          <button disabled={loading} className={styles.primaryButton} type="submit">
            {loading ? "Creating account..." : "Register"}
          </button>
        </form>

        <p className={styles.authHint}>
          Already have an account?{" "}
          <Link href="/login" className={styles.link}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}