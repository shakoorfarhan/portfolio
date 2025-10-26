"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FaRocket, FaEnvelope, FaLock, FaEye, FaEyeSlash, FaCheckCircle } from "react-icons/fa";
import styles from "../../styles/Auth.module.css";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

// --- Validation schema ---
const loginSchema = yup.object({
  email: yup.string().email("Invalid email format").required("Email is required"),
  password: yup.string().min(6, "Password must be at least 6 characters").required("Password is required"),
});

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const stats = [
    { value: "12k+", label: "Applications tracked" },
    { value: "4.8/5", label: "Seeker satisfaction" },
    { value: "3x", label: "Faster callbacks" },
    { value: "24/7", label: "AI job insights" },
  ];

  const highlights = [
    "AI-tailored resumes and cover letters crafted instantly.",
    "Unified tracker keeps follow-ups and outreach on auto-pilot.",
    "Real-time alerts when dream roles match your profile.",
  ];

  const avatarUrls = [
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop&crop=face",
    "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=100&h=100&fit=crop&crop=face",
    "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=100&h=100&fit=crop&crop=face",
  ];

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(loginSchema),
    mode: "onChange",
  });

  const onSubmit = async (form: { email: string; password: string }) => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (response.ok) {
        router.push("/dashboard");
      } else {
        const data = await response.json();
        setError(data.error || "Login failed");
      }
    } catch {
      setError("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.authPage}>
      <div className={styles.authShell}>
        <aside className={styles.authShowcase}>
          <div className={styles.authShowcaseHeader}>
            <span className={styles.authShowcaseBadge}>
              <FaRocket />
              Power up your search
            </span>
            <h2 className={styles.authShowcaseTitle}>
              Stay on top of every opportunity
            </h2>
            <p className={styles.authShowcaseDescription}>
              JobFlow keeps your applications, follow-ups, and AI insights in one
              calming command center so every login moves you closer to the offer.
            </p>
          </div>

          <div className={styles.authShowcaseStats}>
            {stats.map((stat) => (
              <div key={stat.label} className={styles.authShowcaseStat}>
                <span className={styles.authShowcaseStatValue}>{stat.value}</span>
                <span className={styles.authShowcaseStatLabel}>{stat.label}</span>
              </div>
            ))}
          </div>

          <ul className={styles.authShowcaseList}>
            {highlights.map((highlight) => (
              <li key={highlight} className={styles.authShowcaseListItem}>
                <span className={styles.authShowcaseIcon}>
                  <FaCheckCircle />
                </span>
                <span>{highlight}</span>
              </li>
            ))}
          </ul>

          <div className={styles.authShowcaseFooter}>
            <div className={styles.authShowcaseAvatarGroup}>
              {avatarUrls.map((url) => (
                <img
                  key={url}
                  src={url}
                  alt="JobFlow member"
                  className={styles.authShowcaseAvatar}
                />
              ))}
            </div>
            <p className={styles.authShowcaseCaption}>
              Join a community of self-starters landing interviews faster with JobFlow.
            </p>
          </div>
        </aside>

        <div className={styles.authContainer}>
          <div className={`${styles.authHeader} ${styles.authHeaderLeft}`}>
            <div className={styles.authLogo}>
              <FaRocket className={styles.authLogoIcon} />
              JobFlow
            </div>
            <h1 className={styles.authTitle}>Welcome back</h1>
            <p className={styles.authSubtitle}>
              Sign in to pick up your search where you left off.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className={styles.authForm}>
            {error && <div className={styles.errorMessage}>{error}</div>}

            <div className={styles.formGroup}>
              <label htmlFor="email" className={styles.formLabel}>
                <span className={styles.formLabelIcon}>
                  <FaEnvelope />
                </span>
                Email address
              </label>
              <div className={styles.inputWrapper}>
                <FaEnvelope className={styles.inputIcon} />
                <input
                  type="email"
                  id="email"
                  {...register("email")}
                  className={styles.formInput}
                  placeholder="you@example.com"
                />
              </div>
              {errors.email && (
                <div className={styles.fieldError}>{errors.email.message}</div>
              )}
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="password" className={styles.formLabel}>
                <span className={styles.formLabelIcon}>
                  <FaLock />
                </span>
                Password
              </label>
              <div className={styles.passwordWrapper}>
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  {...register("password")}
                  className={styles.formInput}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  className={styles.togglePassword}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
              {errors.password && (
                <div className={styles.fieldError}>{errors.password.message}</div>
              )}
              <div className={styles.authFormLinkRow}>
                <Link href="/forgot-password" className={styles.authLink}>
                  Forgot password?
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={styles.primaryButton}
            >
              {loading ? (
                <>
                  <div className={styles.loadingSpinner}></div>
                  Signing In...
                </>
              ) : (
                <>
                  <FaRocket />
                  Sign In
                </>
              )}
            </button>
          </form>

          <div className={styles.authFooter}>
            <p>
              Don't have an account?{" "}
              <Link href="/register" className={styles.authLink}>
                Create one here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
