"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FaLock, FaEye, FaEyeSlash, FaRocket } from "react-icons/fa";
import styles from "../../styles/Auth.module.css";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import FormErrorSummary from "@/components/FormErrorSummary";

type ResetFormValues = {
  password: string;
  confirm: string;
};

const resetSchema = yup.object({
  password: yup
    .string()
    .min(8, "Password must be at least 8 characters long")
    .max(72, "Password must be less than 72 characters")
    .required("Password is required"),
  confirm: yup
    .string()
    .oneOf([yup.ref("password")], "Passwords must match")
    .required("Please confirm your password"),
});

export default function ResetPasswordClient() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params?.get("token");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [formErrorMessage, setFormErrorMessage] = useState<string | null>(null);
  const [formErrorItems, setFormErrorItems] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    reset,
    formState: { errors },
  } = useForm<ResetFormValues>({
    resolver: yupResolver(resetSchema),
    mode: "onChange",
    defaultValues: {
      password: "",
      confirm: "",
    },
  });

  const onSubmit = async (values: ResetFormValues) => {
    setSuccessMessage(null);
    setFormErrorMessage(null);
    setFormErrorItems([]);
    clearErrors();

    if (!token) {
      setFormErrorMessage(
        "The reset link is invalid or missing. Request a new password reset to continue."
      );
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password: values.password }),
      });

      const data = await res.json().catch(() => null);

      if (res.ok) {
        setSuccessMessage(
          "Password reset successful. Redirecting you to sign in..."
        );
        reset({ password: "", confirm: "" });
        setTimeout(() => router.push("/login"), 2000);
        return;
      }

      if (data?.details?.fieldErrors) {
        Object.entries<string[]>(data.details.fieldErrors).forEach(([field, messages]) => {
          if (!messages || messages.length === 0) return;
          const messageText = messages.filter(Boolean).join(" ");
          if (!messageText) return;
          setError(field as keyof ResetFormValues, { type: "server", message: messageText });
        });
      }

      const formErrors = Array.isArray(data?.details?.formErrors)
        ? data.details.formErrors.filter(Boolean)
        : [];

      setFormErrorMessage(
        data?.error || "We couldn't reset your password. Please try again."
      );
      setFormErrorItems(formErrors);
    } catch (err) {
      console.error("RESET_PASSWORD_SUBMIT_ERROR", err);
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
            <h1 className={styles.authTitle}>Reset your password</h1>
            <p className={styles.authSubtitle}>
              Pick a strong, unique password to keep your search data secure.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className={styles.authForm}>
            <FormErrorSummary message={formErrorMessage} errors={formErrorItems} />
            {successMessage && (
              <div className={styles.successMessage}>{successMessage}</div>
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
                  className={styles.formInput}
                  placeholder="Create a new password"
                  {...register("password")}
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
              {errors.password && (
                <div className={styles.fieldError}>{errors.password.message}</div>
              )}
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
                  className={styles.formInput}
                  placeholder="Confirm your password"
                  {...register("confirm")}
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
              {errors.confirm && (
                <div className={styles.fieldError}>{errors.confirm.message}</div>
              )}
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
