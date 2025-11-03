"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  FaRocket,
  FaEnvelope,
  FaLock,
  FaUser,
  FaEye,
  FaEyeSlash,
  FaCheckCircle,
} from "react-icons/fa";
import styles from "../../styles/Auth.module.css";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import FormErrorSummary from "@/components/FormErrorSummary";
import TurnstileWidget from "@/components/TurnstileWidget";

// Validation schema
const registerSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(60, "Name must be 60 characters or less")
    .matches(/^[^<>]+$/, "Name cannot contain angle brackets")
    .required("Full name is required"),
  email: yup
    .string()
    .trim()
    .max(254, "Email is too long")
    .email("Invalid email format")
    .required("Email is required")
    .transform((value) => (value ? value.trim().toLowerCase() : value)),
  password: yup
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(64, "Password must be 64 characters or less")
    .matches(/[A-Z]/, "Password must contain at least one uppercase letter")
    .matches(/[a-z]/, "Password must contain at least one lowercase letter")
    .matches(/\d/, "Password must contain at least one number")
    .matches(/^[^\s]+$/, "Password cannot contain spaces")
    .required("Password is required"),
  confirmPassword: yup
    .string()
    .matches(/^[^\s]+$/, "Password cannot contain spaces")
    .oneOf([yup.ref("password")], "Passwords do not match")
    .required("Please confirm your password"),
});

type RegisterFormValues = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formErrorMessage, setFormErrorMessage] = useState<string | null>(null);
  const [formErrorItems, setFormErrorItems] = useState<string[]>([]);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const [turnstileToken, setTurnstileToken] = useState<string | null>(
    siteKey ? null : "bypass"
  );
  const [turnstileRefresh, setTurnstileRefresh] = useState(0);
  const [captchaError, setCaptchaError] = useState<string | null>(null);

  const stats = [
    { value: "5 min", label: "Import saved roles & upload your resume" },
    { value: "AI drafts", label: "Tailored resumes and outreach" },
    { value: "Beta", label: "Free while we validate workflows" },
  ];

  const highlights = [
    "Create a focused workspace that fits the way you apply.",
    "Spin up tailored resumes, cover letters, and follow-ups from one profile.",
    "Keep nudges and next steps visible so momentum never fades.",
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
  const avatarDescriptors = ["Career Switcher", "Founder", "Hiring Partner"];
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
  } = useForm<RegisterFormValues>({
    resolver: yupResolver(registerSchema),
    mode: "onChange",
  });

  // ✅ Submit handler (logic unchanged)
  const onSubmit = async (form: RegisterFormValues) => {
    if (siteKey && !turnstileToken) {
      setCaptchaError("Please complete the verification challenge.");
      return;
    }

    setLoading(true);
    setFormErrorMessage(null);
    setFormErrorItems([]);
    clearErrors();

    try {
      const payload = {
        name: form.name.trim().replace(/\s+/g, " "),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        turnstileToken: siteKey ? turnstileToken : undefined,
      };

      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);

      if (response.ok) {
        const redirect = data?.redirect ?? "/profile";
        router.push(redirect);
        return;
      }

      if (siteKey) {
        setTurnstileToken(null);
        setTurnstileRefresh((value) => value + 1);
      }

      if (data?.details?.fieldErrors) {
        Object.entries<string[]>(data.details.fieldErrors).forEach(([field, messages]) => {
          if (!messages || messages.length === 0) return;
          const message = messages.filter(Boolean).join(" ");
          if (!message) return;
          setError(field as keyof RegisterFormValues, { type: "server", message });
        });
      }

      const formErrors = Array.isArray(data?.details?.formErrors)
        ? data.details.formErrors.filter(Boolean)
        : [];

      if (data?.code === "invalid_captcha") {
        setCaptchaError("Verification failed. Please try again.");
      }

      setFormErrorMessage(data?.error || "Registration failed. Please review the highlighted fields.");
      setFormErrorItems(formErrors);
    } catch (err) {
      console.error("REGISTER_SUBMIT_ERROR", err);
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
              Future-proof your hunt
            </span>
            <h2 className={styles.authShowcaseTitle}>
              Set up a calmer job-search cockpit
            </h2>
            <p className={styles.authShowcaseDescription}>
              Import your experience once, sync the roles you care about, and let JobPilot handle documents, reminders, and follow-ups alongside you.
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
              Builders, founders, and career switchers join the JobPilot beta to keep their search organized.
            </p>
          </div>
        </aside>

        <div className={styles.authContainer}>
          <div className={`${styles.authHeader} ${styles.authHeaderLeft}`}>
            <div className={styles.authLogo}>
              <FaRocket className={styles.authLogoIcon} />
              JobPilot
            </div>
            <h1 className={styles.authTitle}>Create your account</h1>
            <p className={styles.authSubtitle}>
              We’ll help you go from profile to signed offer without the busywork.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className={styles.authForm}>
            <FormErrorSummary message={formErrorMessage} errors={formErrorItems} />

            <div className={styles.formGroup}>
              <label htmlFor="name" className={styles.formLabel}>
                <span className={styles.formLabelIcon}>
                  <FaUser />
                </span>
                Full name
              </label>
              <input
                id="name"
                {...register("name")}
                className={styles.formInputRegister}
                placeholder="Your full name"
              />
              {errors.name && (
                <div className={styles.fieldError}>{errors.name.message}</div>
              )}
            </div>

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
                {...register("email")}
                className={styles.formInputRegister}
                placeholder="you@example.com"
              />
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
                  id="password"
                  type={showPassword ? "text" : "password"}
                  {...register("password")}
                  className={styles.formInputRegister}
                  placeholder="Create a strong password"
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
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="confirmPassword" className={styles.formLabel}>
                <span className={styles.formLabelIcon}>
                  <FaLock />
                </span>
                Confirm password
              </label>
              <div className={styles.passwordWrapper}>
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  {...register("confirmPassword")}
                  className={styles.formInputRegister}
                  placeholder="Confirm your password"
                />
                <button
                  type="button"
                  className={styles.togglePassword}
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
              {errors.confirmPassword && (
                <div className={styles.fieldError}>
                  {errors.confirmPassword.message}
                </div>
              )}
            </div>

            {siteKey ? (
              <div className={styles.captchaWrapper}>
                <TurnstileWidget
                  key={turnstileRefresh}
                  siteKey={siteKey}
                  refresh={turnstileRefresh}
                  onVerify={(token) => {
                    setTurnstileToken(token);
                    setCaptchaError(null);
                  }}
                  onExpire={() => {
                    setTurnstileToken(null);
                    setCaptchaError("Verification expired. Please try again.");
                  }}
                />
                {captchaError && (
                  <p className={styles.captchaError}>{captchaError}</p>
                )}
              </div>
            ) : (
              <p className={styles.captchaNote}>
                Human verification is disabled in this environment.
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className={styles.primaryButton}
            >
              {loading ? (
                <>
                  <div className={styles.loadingSpinner}></div>
                  Creating Account...
                </>
              ) : (
                <>
                  <FaRocket />
                  Create Account
                </>
              )}
            </button>
          </form>

          <div className={styles.authFooter}>
            <p>
              Already have an account?{" "}
              <Link href="/login" className={styles.authLink}>
                Sign in here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
