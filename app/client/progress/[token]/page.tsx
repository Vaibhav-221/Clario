import type { Metadata } from "next";
import { ClientProgress } from "@/components/plan/client-progress";

export const metadata: Metadata = {
  title: "Project progress | Clario",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function ClientProgressPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ClientProgress token={token} />;
}
