import { NextResponse } from "next/server";
import { getAdminFirestore, isFirebaseAdminConfigured, verifyFirebaseIdToken } from "@/lib/firebase/admin";
import type { ProposalDraft } from "@/lib/proposals/types";

const limits = { title: 120, summary: 2000, scope: 8000, timeline: 1000, estimatedCost: 1000, assumptions: 3000 } as const;
const editableProposalFields = ["title", "summary", "scope", "deliverables", "timeline", "estimatedCost", "assumptions"] as const;
const editableProposalFieldSet = new Set<string>(editableProposalFields);

function isProposalDraft(value: unknown): value is ProposalDraft {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const proposal = value as Record<string, unknown>;
  const keys = Object.keys(proposal);
  if (keys.length !== editableProposalFields.length || keys.some((key) => !editableProposalFieldSet.has(key))) return false;
  return Object.entries(limits).every(([field, limit]) => typeof proposal[field] === "string" && (proposal[field] as string).length <= limit) &&
    Array.isArray(proposal.deliverables) && proposal.deliverables.length <= 20 &&
    proposal.deliverables.every((item) => typeof item === "string" && item.length <= 500);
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

export async function POST(request: Request, { params }: { params: Promise<{ projectId: string; proposalId: string }> }) {
  const match = request.headers.get("authorization")?.match(/^Bearer (.+)$/i);
  if (!match || !isFirebaseAdminConfigured()) return NextResponse.json({ error: "Sign in to create an editable copy." }, { status: 401 });
  let uid: string;
  try { uid = await verifyFirebaseIdToken(match[1]); }
  catch { return NextResponse.json({ error: "Your session is invalid. Sign in again." }, { status: 401 }); }
  const { projectId, proposalId } = await params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(projectId) || !/^[A-Za-z0-9_-]{1,128}$/.test(proposalId)) return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
  try {
    const db = getAdminFirestore();
    const projectRef = db.collection("projects").doc(projectId);
    const project = await projectRef.get();
    if (!project.exists || project.data()?.ownerUid !== uid) return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
    const source = await projectRef.collection("proposals").doc(proposalId).get();
    if (!source.exists || source.data()?.ownerUid !== uid) return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
    const latest = await projectRef.collection("proposals").orderBy("version", "desc").limit(1).get();
    const now = new Date();
    const data = source.data()!;
    const ref = projectRef.collection("proposals").doc();
    const draft = { title: String(data.title ?? ""), summary: String(data.summary ?? ""), scope: String(data.scope ?? ""), deliverables: Array.isArray(data.deliverables) ? data.deliverables : [], timeline: String(data.timeline ?? ""), estimatedCost: String(data.estimatedCost ?? ""), assumptions: String(data.assumptions ?? ""), projectId, ownerUid: uid, version: (latest.docs[0]?.data().version ?? 0) + 1, status: "draft", feedback: data.feedback ?? null, createdAt: now, updatedAt: now, publishedAt: null, decidedAt: null };
    await ref.create(draft);
    return NextResponse.json({ proposal: { ...draft, id: ref.id, createdAt: now.toISOString(), updatedAt: now.toISOString() } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Proposal copy failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "Clario could not create an editable proposal copy." }, { status: 503 });
  }
}
