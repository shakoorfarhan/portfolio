"use client";

import { useState } from "react";
import Link from "next/link";
import { FaEnvelope, FaRocket } from "react-icons/fa";
import styles from "@/styles/Auth.module.css";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import FormErrorSummary from "@/components/FormErrorSummary";

type ForgotFormValues = {
  email: string;
};

const forgotSchema = yup.object({
  email: yup
    .string()
    .email("Please enter a valid email address")
    .required("Email is required"),
});

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [formErrorMessage, setFormErrorMessage] = useState<string | null>(null);
  const [formErrorItems, setFormErrorItems] = useState<string[]>([]);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<ForgotFormValues>({
    resolver: yupResolver(forgotSchema),
    mode: "onChange",
  });

  const onSubmit = async ({ email }: ForgotFormValues) => {
    setLoading(true);
    setFormErrorMessage(null);
    setFormErrorItems([]);
    clearErrors();
    setMessage(null);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json().catch(() => null);

      if (res.ok) {
        setMessage(
          "If that email exists, a password reset link is on the way. Check your inbox in the next few minutes."
        );
        return;
      }

      if (data?.details?.fieldErrors) {
        Object.entries<string[]>(data.details.fieldErrors).forEach(([field, messages]) => {
          if (!messages || messages.length === 0) return;
          const messageText = messages.filter(Boolean).join(" ");
          if (!messageText) return;
          setError(field as keyof ForgotFormValues, { type: "server", message: messageText });
        });
      }

      const formErrors = Array.isArray(data?.details?.formErrors)
        ? data.details.formErrors.filter(Boolean)
        : [];

      setFormErrorMessage(
        data?.error || "We couldn't start the reset process. Please try again."
      );
      setFormErrorItems(formErrors);
    } catch (err) {
      console.error("FORGOT_PASSWORD_SUBMIT_ERROR", err);
      setFormErrorMessage("Unexpected error. Please try again shortly.");
      setFormErrorItems([]);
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
              JobPilot
            </div>
            <h1 className={styles.authTitle}>Forgot your password?</h1>
            <p className={styles.authSubtitle}>
              Enter the email you use with JobPilot and we&apos;ll send a secure reset link.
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
              <input
                id="email"
                type="email"
                className={styles.formInput}
                placeholder="you@example.com"
                {...register("email")}
              />
              {errors.email && (
                <div className={styles.fieldError}>{errors.email.message}</div>
              )}
            </div>

            <button
              type="submit"
              className={styles.primaryButton}
              disabled={loading}
            >
              {loading ? "Sending..." : "Send reset link"}
            </button>

            {message && <div className={styles.successMessage}>{message}</div>}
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
