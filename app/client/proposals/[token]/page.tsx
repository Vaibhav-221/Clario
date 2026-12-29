import type { Metadata } from "next";
import { ClientProposalReview } from "@/components/client/proposal-review";

export const metadata: Metadata = {
  title: "Project proposal | Clario",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function ClientProposalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ClientProposalReview token={token} />;
}
