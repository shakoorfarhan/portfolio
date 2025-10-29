"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FaRocket, FaEnvelope, FaLock, FaEye, FaEyeSlash, FaCheckCircle } from "react-icons/fa";
import styles from "../../styles/Auth.module.css";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import FormErrorSummary from "@/components/FormErrorSummary";

// --- Validation schema ---
const loginSchema = yup.object({
  email: yup.string().email("Invalid email format").required("Email is required"),
  password: yup.string().min(6, "Password must be at least 6 characters").required("Password is required"),
});

type LoginFormValues = {
  email: string;
  password: string;
};

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formErrorMessage, setFormErrorMessage] = useState<string | null>(null);
  const [formErrorItems, setFormErrorItems] = useState<string[]>([]);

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

  const createShowcaseAvatar = (label: string, color: string) => {
    const initials = label
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 128 128'><rect width='128' height='128' rx='36' fill='${color}'/><text x='50%' y='54%' dominant-baseline='middle' text-anchor='middle' font-size='48' font-weight='600' fill='%23ffffff' font-family='Inter, sans-serif'>${initials}</text></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  };

  const avatarPalette = ["#2563EB", "#7C3AED", "#0EA5E9"];
  const avatarDescriptors = ["Product Lead", "Design Partner", "Hiring Ally"];
  const avatarPlaceholders = avatarDescriptors.map((label, idx) => ({
    label,
    src: createShowcaseAvatar(label, avatarPalette[idx % avatarPalette.length]),
  }));

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: yupResolver(loginSchema),
    mode: "onChange",
  });

  const onSubmit = async (form: LoginFormValues) => {
    setLoading(true);
    setFormErrorMessage(null);
    setFormErrorItems([]);
    clearErrors();

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await response.json().catch(() => null);

      if (response.ok) {
        const redirect = data?.redirect ?? "/dashboard";
        router.push(redirect);
        return;
      }

      if (data?.details?.fieldErrors) {
        Object.entries<string[]>(data.details.fieldErrors).forEach(([field, messages]) => {
          if (!messages || messages.length === 0) return;
          const message = messages.filter(Boolean).join(" ");
          if (!message) return;
          setError(field as keyof LoginFormValues, { type: "server", message });
        });
      }

      const formErrors = Array.isArray(data?.details?.formErrors)
        ? data.details.formErrors.filter(Boolean)
        : [];

      setFormErrorMessage(data?.error || "We couldn't sign you in. Please try again.");
      setFormErrorItems(formErrors);
    } catch (err) {
      console.error("LOGIN_SUBMIT_ERROR", err);
      setFormErrorMessage("An unexpected error occurred. Please try again.");
      setFormErrorItems([]);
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
              {avatarPlaceholders.map((avatar) => (
                <img
                  key={avatar.label}
                  src={avatar.src}
                  alt={`${avatar.label} placeholder`}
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
            <FormErrorSummary message={formErrorMessage} errors={formErrorItems} />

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
