// src/components/LogoutButton.tsx
"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onLogout() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/login");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button onClick={onLogout} className="px-3 py-1 rounded border">
      {loading ? "Logging out..." : "Logout"}
    </button>
  );
}