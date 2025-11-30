// src/app/dashboard/page.tsx
import { redirect } from "next/navigation";
import { deleteSession } from "@/lib/session";
import { fetchSessionUser } from "@/lib/authz";
import ModernDashboard from "@/components/ModernDashboard";

export default async function DashboardPage() {
  const snapshot = await fetchSessionUser();
  if (!snapshot) redirect("/login");
  if (snapshot.user.status !== "active") {
    await deleteSession();
    redirect("/login?status=inactive");
  }
  return <ModernDashboard />;
}
