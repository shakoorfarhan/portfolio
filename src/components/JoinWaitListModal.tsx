"use client";

import { useState } from "react";
import styles from "@/styles/Landing.module.css";

interface JoinWaitlistModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function JoinWaitlistModal({ isOpen, onClose }: JoinWaitlistModalProps) {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);

    try {
      // Replace this endpoint with your API or webhook (e.g., /api/waitlist or Airtable / Notion)
      await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "ai-landing" }),
      });
      setSubmitted(true);
    } catch (error) {
      console.error("Waitlist submission failed:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modalCard}>
        <button className={styles.modalClose} onClick={onClose} aria-label="Close modal">
          ✕
        </button>

        {submitted ? (
          <div className={styles.modalSuccess}>
            <h2>You're on the list 🎉</h2>
            <p>We’ll email you as soon as the JobPilot Chrome Extension goes live.</p>
          </div>
        ) : (
          <>
            <h2>Join the Private Beta</h2>
            <p>Enter your email to get early access when we open more Chrome extension invites.</p>

            <form onSubmit={handleSubmit} className={styles.modalForm}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
              <button type="submit" disabled={loading}>
                {loading ? "Joining..." : "Join Waitlist"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}