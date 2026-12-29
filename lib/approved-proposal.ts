import "server-only";

import type { Firestore } from "firebase-admin/firestore";

export type ApprovedProposal = { scope: string; exclusions: string; phases: string; timeline: string };

export async function getApprovedProposal(db: Firestore, projectId: string): Promise<ApprovedProposal | null> {
  const versions = await db.collection("projects").doc(projectId).collection("proposals").orderBy("version", "desc").limit(50).get();
  const data = versions.docs.map((doc) => doc.data()).find((item) => item.status === "approved");
  if (!data) return null;
  const deliverables: string[] = Array.isArray(data.deliverables) ? data.deliverables.map(String) : [];
  return {
    scope: [String(data.scope ?? ""), "Deliverables:", ...deliverables, "Assumptions:", String(data.assumptions ?? "")].join("\n"),
    exclusions: "",
    phases: deliverables.join("\n"),
    timeline: String(data.timeline ?? ""),
  };
}
