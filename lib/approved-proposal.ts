import "server-only";

import type { Firestore } from "firebase-admin/firestore";
import { createHash } from "node:crypto";

export type ApprovedProposal = { proposalId: string; version: number; fingerprint: string; title: string; summary: string; scope: string; deliverables: string[]; exclusions: string; timeline: string };

export async function getApprovedProposal(db: Firestore, projectId: string): Promise<ApprovedProposal | null> {
  const versions = await db.collection("projects").doc(projectId).collection("proposals").orderBy("version", "desc").limit(50).get();
  const approved = versions.docs.map((doc) => ({ id: doc.id, data: doc.data() })).find((item) => item.data.status === "approved");
  const data = approved?.data;
  if (!data) return null;
  const deliverables: string[] = Array.isArray(data.deliverables) ? data.deliverables.map(String) : [];
  const title = String(data.title ?? "Approved project proposal");
  const summary = String(data.summary ?? "");
  const scopeText = String(data.scope ?? "");
  const timeline = String(data.timeline ?? "");
  const assumptions = String(data.assumptions ?? "");
  const fingerprint = createHash("sha256").update(JSON.stringify({ title, summary, scopeText, deliverables, timeline, assumptions })).digest("hex");
  return {
    proposalId: approved?.id ?? "",
    version: Number(data.version ?? 0),
    fingerprint,
    title,
    summary,
    scope: [scopeText, "Deliverables:", ...deliverables, "Assumptions:", assumptions].join("\n"),
    deliverables,
    exclusions: "",
    timeline: String(data.timeline ?? ""),
  };
}
