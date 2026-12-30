import { NextResponse } from "next/server";
import { Timestamp } from "firebase-admin/firestore";
import { hashClientToken, isClientToken, readJsonBody } from "@/lib/client-requirements";
import { getAdminFirestore, isFirebaseAdminConfigured } from "@/lib/firebase/admin";

const noStore = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

async function loadReview(token: string) {
  if (!isClientToken(token)) return { error: "invalid" as const };
  if (!isFirebaseAdminConfigured()) return { error: "unavailable" as const };
  const db = getAdminFirestore();
  const accessRef = db.collection("proposalAccess").doc(hashClientToken(token));
  const access = await accessRef.get();
  if (!access.exists) return { error: "invalid" as const };
  const accessData = access.data()!;
  if (accessData.revokedAt) return { error: "revoked" as const };
  if (!(accessData.expiresAt instanceof Timestamp) || accessData.expiresAt.toMillis() <= Date.now()) return { error: "expired" as const };
  const projectRef = db.collection("projects").doc(String(accessData.projectId));
  const [project, proposal] = await Promise.all([
    projectRef.get(),
    projectRef.collection("proposals").doc(String(accessData.proposalId)).get(),
  ]);
  if (!project.exists || !proposal.exists || project.data()?.ownerUid !== accessData.ownerUid || proposal.data()?.ownerUid !== accessData.ownerUid) {
    return { error: "invalid" as const };
  }
  const projectData = project.data()!;
  if (projectData.activeProposalId !== undefined && projectData.activeProposalId !== null && projectData.activeProposalId !== accessData.proposalId) {
    return { error: "revoked" as const };
  }
  return { db, accessRef, accessData, projectRef, projectData, proposalData: proposal.data()! };
}

function proposalView(data: FirebaseFirestore.DocumentData) {
  return {
    title: String(data.title ?? "Project proposal"),
    summary: String(data.summary ?? ""),
    scope: String(data.scope ?? ""),
    deliverables: Array.isArray(data.deliverables) ? data.deliverables.filter((item): item is string => typeof item === "string") : [],
    timeline: String(data.timeline ?? ""),
    estimatedCost: String(data.estimatedCost ?? ""),
    assumptions: String(data.assumptions ?? ""),
    version: typeof data.version === "number" ? data.version : 1,
    decidedAt: data.decidedAt instanceof Timestamp ? data.decidedAt.toDate().toISOString() : null,
    status: data.status === "approved" || data.status === "changes_requested" ? data.status : "shared",
    feedback: typeof data.feedback === "string" ? data.feedback : null,
  };
}

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  try {
    const review = await loadReview(token);
    if ("error" in review) {
      const status = review.error === "unavailable" ? 503 : review.error === "invalid" ? 404 : 410;
      return NextResponse.json({ error: "This proposal link is invalid, expired, or revoked." }, { status, headers: noStore });
    }
    return NextResponse.json({
      projectName: String(review.projectData.name ?? "Project"),
      clientName: String(review.projectData.client ?? "Client"),
      proposal: proposalView(review.proposalData),
    }, { headers: noStore });
  } catch (error) {
    console.error("Shared proposal load failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "This proposal is temporarily unavailable." }, { status: 503, headers: noStore });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const body = await readJsonBody(request, 8_192);
  if (!body || typeof body !== "object" || !("decision" in body) || (body.decision !== "approve" && body.decision !== "request_changes")) {
    return NextResponse.json({ error: "Choose approve or request changes." }, { status: 400, headers: noStore });
  }
  const decision = body.decision;
  const feedback = "feedback" in body && typeof body.feedback === "string" ? body.feedback.trim() : "";
  if (decision === "request_changes" && (feedback.length < 10 || feedback.length > 4_000)) {
    return NextResponse.json({ error: "Add feedback between 10 and 4,000 characters." }, { status: 400, headers: noStore });
  }
  try {
    const review = await loadReview(token);
    if ("error" in review) {
      const status = review.error === "unavailable" ? 503 : review.error === "invalid" ? 404 : 410;
      return NextResponse.json({ error: "This proposal link is invalid, expired, or revoked." }, { status, headers: noStore });
    }
    if (review.proposalData.status !== "shared" || review.accessData.reviewedAt) {
      return NextResponse.json({ error: "This proposal has already been reviewed." }, { status: 409, headers: noStore });
    }
    const proposalRef = review.projectRef.collection("proposals").doc(String(review.accessData.proposalId));
    await review.db.runTransaction(async (transaction) => {
      const [accessSnapshot, proposalSnapshot, projectSnapshot] = await Promise.all([
        transaction.get(review.accessRef),
        transaction.get(proposalRef),
        transaction.get(review.projectRef),
      ]);
      const access = accessSnapshot.data();
      const proposal = proposalSnapshot.data();
      const project = projectSnapshot.data();
      if (!accessSnapshot.exists || !proposalSnapshot.exists || !projectSnapshot.exists || access?.revokedAt ||
        !(access?.expiresAt instanceof Timestamp) || access.expiresAt.toMillis() <= Date.now() ||
        project?.ownerUid !== review.accessData.ownerUid ||
        (project?.activeProposalId !== undefined && project.activeProposalId !== null && project.activeProposalId !== access?.proposalId)) {
        throw new Error("PROPOSAL_LINK_INACTIVE");
      }
      if (access.reviewedAt || proposal?.status !== "shared") throw new Error("PROPOSAL_ALREADY_REVIEWED");
      const now = Timestamp.now();
      transaction.update(proposalRef, {
        status: decision === "approve" ? "approved" : "changes_requested",
        feedback: decision === "request_changes" ? feedback : null,
        decidedAt: now,
        updatedAt: now,
      });
      transaction.update(review.accessRef, { reviewedAt: now });
      transaction.update(review.projectRef, { status: "Planning", updatedAt: now });
    });
    return NextResponse.json({ status: decision === "approve" ? "approved" : "changes_requested" }, { headers: noStore });
  } catch (error) {
    if (error instanceof Error && error.message === "PROPOSAL_ALREADY_REVIEWED") {
      return NextResponse.json({ error: "This proposal has already been reviewed." }, { status: 409, headers: noStore });
    }
    if (error instanceof Error && error.message === "PROPOSAL_LINK_INACTIVE") {
      return NextResponse.json({ error: "This proposal link is expired or revoked." }, { status: 410, headers: noStore });
    }
    console.error("Proposal review failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "Clario could not save your response." }, { status: 503, headers: noStore });
  }
}
