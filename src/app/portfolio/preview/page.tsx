import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import PortfolioPreview from "@/components/PortfolioPreview";

export default async function PortfolioPreviewPage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return <PortfolioPreview />;
}
