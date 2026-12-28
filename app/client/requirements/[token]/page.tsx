import type { Metadata } from "next";
import { ClientRequirementForm } from "@/components/client/requirement-form";

export const metadata: Metadata = {
  title: "Client clarification | Clario",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function ClientRequirementsPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ClientRequirementForm token={token} />;
}
