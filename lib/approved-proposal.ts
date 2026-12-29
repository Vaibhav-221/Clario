import "server-only";

import type { Firestore } from "firebase-admin/firestore";

export type ApprovedProposal = { scope: string; exclusions: string; phases: string; timeline: string };

export async function getApprovedProposal(db: Firestore, projectId: string): Promise<ApprovedProposal | null> {
  const data = (await db.collection("proposals").doc(projectId).get()).data();
  if (data?.status !== "approved") return null;
  return {
    scope: String(data.content?.scope ?? ""),
    exclusions: String(data.content?.exclusions ?? ""),
    phases: String(data.content?.phases ?? ""),
    timeline: String(data.content?.timeline ?? ""),
  };
}
