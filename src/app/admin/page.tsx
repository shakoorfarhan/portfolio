import { redirect } from "next/navigation";
import AdminDashboard from "@/components/AdminDashboard";
import { fetchSessionUser } from "@/lib/authz";
import { deleteSession } from "@/lib/session";

export default async function AdminPage() {
  const snapshot = await fetchSessionUser();
  if (!snapshot) {
    redirect("/login");
  }

  if (snapshot.user.status !== "active") {
    await deleteSession();
    redirect("/login?status=inactive");
  }

  if (snapshot.user.role !== "admin") {
    redirect("/dashboard");
  }

  return <AdminDashboard />;
}
