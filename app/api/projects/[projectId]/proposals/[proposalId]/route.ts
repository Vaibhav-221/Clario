import { NextResponse } from "next/server";
import { getAdminFirestore, isFirebaseAdminConfigured, verifyFirebaseIdToken } from "@/lib/firebase/admin";
import type { ProposalDraft } from "@/lib/proposals/types";

const limits = { title: 120, summary: 2000, scope: 8000, timeline: 1000, estimatedCost: 1000, assumptions: 3000 } as const;

function isProposalDraft(value: unknown): value is ProposalDraft {
  if (!value || typeof value !== "object") return false;
  const proposal = value as Record<string, unknown>;
  return Object.entries(limits).every(([field, limit]) => typeof proposal[field] === "string" && (proposal[field] as string).trim().length > 0 && (proposal[field] as string).length <= limit) &&
    Array.isArray(proposal.deliverables) && proposal.deliverables.length > 0 && proposal.deliverables.length <= 20 &&
    proposal.deliverables.every((item) => typeof item === "string" && item.trim().length > 0 && item.length <= 500);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ projectId: string; proposalId: string }> }) {
  const match = request.headers.get("authorization")?.match(/^Bearer (.+)$/i);
  if (!match || !isFirebaseAdminConfigured()) return NextResponse.json({ error: "Sign in to save this proposal." }, { status: 401 });
  let uid: string;
  try { uid = await verifyFirebaseIdToken(match[1]); }
  catch { return NextResponse.json({ error: "Your session is invalid. Sign in again." }, { status: 401 }); }

  const { projectId, proposalId } = await params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(projectId) || !/^[A-Za-z0-9_-]{1,128}$/.test(proposalId)) {
    return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
  }
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Proposal data is invalid." }, { status: 400 }); }
  if (!isProposalDraft(body)) return NextResponse.json({ error: "Complete each proposal field before saving." }, { status: 400 });
  try {
    const db = getAdminFirestore();
    const project = await db.collection("projects").doc(projectId).get();
    if (!project.exists || project.data()?.ownerUid !== uid) return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
    const proposalRef = project.ref.collection("proposals").doc(proposalId);
    const proposal = await proposalRef.get();
    if (!proposal.exists || proposal.data()?.ownerUid !== uid) return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
    if (proposal.data()?.status !== "draft") return NextResponse.json({ error: "Only draft proposals can be edited." }, { status: 409 });
    await proposalRef.update({ ...body, updatedAt: new Date() });
    return NextResponse.json({ saved: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Proposal save failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "Clario could not save this proposal." }, { status: 503 });
  }
}
