// src/app/dashboard/page.tsx
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import PortfolioHome from "@/components/PortfolioHome";

export default async function DashboardPage() {
  const sess = await getSession();
  if (!sess) redirect("/login");
  return <PortfolioHome />;
}