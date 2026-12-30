import { NextResponse } from "next/server";
import { Timestamp } from "firebase-admin/firestore";
import { CLIENT_LINK_TTL_MS, createClientToken, hashClientToken } from "@/lib/client-requirements";
import { getAdminFirestore, isFirebaseAdminConfigured, verifyFirebaseIdToken } from "@/lib/firebase/admin";

export async function POST(request: Request, { params }: { params: Promise<{ projectId: string; proposalId: string }> }) {
  const match = request.headers.get("authorization")?.match(/^Bearer (.+)$/i);
  if (!match || !isFirebaseAdminConfigured()) return NextResponse.json({ error: "Sign in to share this proposal." }, { status: 401 });
  let uid: string;
  try { uid = await verifyFirebaseIdToken(match[1]); }
  catch { return NextResponse.json({ error: "Your session is invalid. Sign in again." }, { status: 401 }); }

  const { projectId, proposalId } = await params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(projectId) || !/^[A-Za-z0-9_-]{1,128}$/.test(proposalId)) {
    return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
  }
  try {
    const db = getAdminFirestore();
    const projectRef = db.collection("projects").doc(projectId);
    const project = await projectRef.get();
    if (!project.exists || project.data()?.ownerUid !== uid) return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
    const proposalRef = projectRef.collection("proposals").doc(proposalId);
    const proposal = await proposalRef.get();
    if (!proposal.exists || proposal.data()?.ownerUid !== uid) return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
    if (proposal.data()?.status !== "draft" && proposal.data()?.status !== "shared") {
      return NextResponse.json({ error: "Only a draft or awaiting-client proposal can be shared." }, { status: 409 });
    }
    const content = proposal.data()!;
    if (![content.title, content.summary, content.scope, content.timeline, content.estimatedCost].every((value) => typeof value === "string" && value.trim()) || !Array.isArray(content.deliverables) || !content.deliverables.some((item) => typeof item === "string" && item.trim())) {
      return NextResponse.json({ error: "Complete the proposal title, summary, scope, deliverables, timeline, cost, and assumptions before sharing." }, { status: 400 });
    }

    const token = createClientToken();
    const tokenHash = hashClientToken(token);
    const now = Timestamp.now();
    const expiresAt = Timestamp.fromMillis(now.toMillis() + CLIENT_LINK_TTL_MS);
    const existingLinks = await db.collection("proposalAccess").where("proposalId", "==", proposalId).get();
    const batch = db.batch();
    for (const link of existingLinks.docs) {
      if (link.data().projectId === projectId && link.data().ownerUid === uid && !link.data().revokedAt) {
        batch.update(link.ref, { revokedAt: now });
      }
    }
    batch.create(db.collection("proposalAccess").doc(tokenHash), {
      ownerUid: uid,
      projectId,
      proposalId,
      createdAt: now,
      expiresAt,
      revokedAt: null,
      reviewedAt: null,
    });
    batch.update(proposalRef, { status: "shared", publishedAt: now, updatedAt: now });
    // The active proposal pointer makes links for older proposal versions unusable.
    batch.update(projectRef, { status: "Pending Approval", activeProposalId: proposalId, updatedAt: now });
    await batch.commit();
    return NextResponse.json({ url: `${new URL(request.url).origin}/client/proposals/${token}`, expiresAt: expiresAt.toDate().toISOString() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Proposal link creation failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "Clario could not create the proposal link." }, { status: 503 });
  }
}
