// src/app/dashboard/page.tsx
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import UserDashboard from "@/components/UserDashboard";

export default async function DashboardPage() {
  const sess = await getSession();
  if (!sess) redirect("/login");
  return <UserDashboard />;
}