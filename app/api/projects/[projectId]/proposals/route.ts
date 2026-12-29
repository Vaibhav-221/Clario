import { NextResponse } from "next/server";
import { Timestamp } from "firebase-admin/firestore";
import { generateProposalDraft } from "@/lib/gemini/proposal";
import { getAdminFirestore, isFirebaseAdminConfigured, verifyFirebaseIdToken } from "@/lib/firebase/admin";
import { readJsonBody } from "@/lib/client-requirements";
import type { ClientClarificationResponse, SavedProposal } from "@/lib/proposals/types";

const idPattern = /^[A-Za-z0-9_-]{1,128}$/;
function serializeProposal(id: string, data: FirebaseFirestore.DocumentData, projectId: string): SavedProposal {
  const toIso = (value: unknown) => value instanceof Timestamp ? value.toDate().toISOString() : null;
  return {
    id,
    projectId,
    title: String(data.title ?? ""),
    summary: String(data.summary ?? ""),
    scope: String(data.scope ?? ""),
    deliverables: Array.isArray(data.deliverables) ? data.deliverables.filter((item): item is string => typeof item === "string") : [],
    timeline: String(data.timeline ?? ""),
    estimatedCost: String(data.estimatedCost ?? ""),
    assumptions: String(data.assumptions ?? ""),
    version: typeof data.version === "number" ? data.version : 1,
    status: data.status === "shared" || data.status === "changes_requested" || data.status === "approved" ? data.status : "draft",
    feedback: typeof data.feedback === "string" ? data.feedback : null,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
    publishedAt: toIso(data.publishedAt),
    decidedAt: toIso(data.decidedAt),
  };
}

function serializeResponse(id: string, data: FirebaseFirestore.DocumentData): ClientClarificationResponse {
  const answers = Array.isArray(data.answers) ? data.answers.flatMap((answer) => {
    if (!answer || typeof answer !== "object") return [];
    const questionId = typeof answer.questionId === "string" ? answer.questionId : typeof answer.id === "string" ? answer.id : null;
    if (!questionId || typeof answer.category !== "string" || typeof answer.prompt !== "string" || typeof answer.answer !== "string") return [];
    return [{ questionId, category: answer.category, prompt: answer.prompt, answer: answer.answer }];
  }) : [];
  return { id, answers, submittedAt: data.submittedAt instanceof Timestamp ? data.submittedAt.toDate().toISOString() : null };
}

async function authenticate(request: Request): Promise<string | null> {
  const match = request.headers.get("authorization")?.match(/^Bearer (.+)$/i);
  if (!match || !isFirebaseAdminConfigured()) return null;
  try {
    return await verifyFirebaseIdToken(match[1]);
  } catch {
    return null;
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const uid = await authenticate(request);
  if (!uid) return NextResponse.json({ error: "Sign in to manage proposals." }, { status: 401 });
  const { projectId } = await params;
  if (!idPattern.test(projectId)) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  try {
    const db = getAdminFirestore();
    const projectRef = db.collection("projects").doc(projectId);
    const [projectSnapshot, analysisSnapshot, responseSnapshots, proposalSnapshots] = await Promise.all([
      projectRef.get(),
      projectRef.collection("analyses").doc("current").get(),
      db.collection("clientResponses").where("projectId", "==", projectId).limit(50).get(),
      projectRef.collection("proposals").orderBy("version", "desc").limit(50).get(),
    ]);
    if (!projectSnapshot.exists || projectSnapshot.data()?.ownerUid !== uid) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }
    const analysis = analysisSnapshot.data();
    const responses = responseSnapshots.docs.filter((snapshot) => snapshot.data().ownerUid === uid).map((snapshot) => serializeResponse(snapshot.id, snapshot.data()));
    const proposals = proposalSnapshots.docs.map((snapshot) => serializeProposal(snapshot.id, snapshot.data(), projectId));
    return NextResponse.json({
      project: { id: projectId, name: projectSnapshot.data()?.name ?? "Project", client: projectSnapshot.data()?.client ?? "Client" },
      sourceText: analysis?.ownerUid === uid && analysis?.projectId === projectId && typeof analysis.sourceText === "string"
        ? analysis.sourceText : String(projectSnapshot.data()?.description ?? ""),
      analysisSummary: analysis?.ownerUid === uid && typeof analysis.analysis?.summary === "string" ? analysis.analysis.summary : "",
      confirmed: analysis?.ownerUid === uid && Array.isArray(analysis.analysis?.confirmed)
        ? analysis.analysis.confirmed.flatMap((item: unknown) => item && typeof item === "object" && "requirement" in item && typeof item.requirement === "string" ? [item.requirement] : []) : [],
      openQuestions: analysis?.ownerUid === uid ? extractOpenQuestions(analysis.analysis) : [],
      responses,
      proposals,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Proposal workspace load failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "Clario could not load this proposal workspace." }, { status: 503 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const uid = await authenticate(request);
  if (!uid) return NextResponse.json({ error: "Sign in to draft a proposal." }, { status: 401 });
  const { projectId } = await params;
  if (!idPattern.test(projectId)) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  const body = await readJsonBody(request, 16_384);
  if (!body || typeof body !== "object" || !("brief" in body) || typeof body.brief !== "string" || !body.brief.trim()) {
    return NextResponse.json({ error: "Add the full project brief before drafting a proposal." }, { status: 400 });
  }
  const brief = body.brief.trim();
  if (brief.length > 12_000) return NextResponse.json({ error: "Keep the project brief under 12,000 characters." }, { status: 413 });
  const includeClientAnswers = "includeClientAnswers" in body && body.includeClientAnswers === true;
  const revisionProposalId = "revisionProposalId" in body && typeof body.revisionProposalId === "string" ? body.revisionProposalId : "";
  if (revisionProposalId && !idPattern.test(revisionProposalId)) return NextResponse.json({ error: "The revision reference is invalid." }, { status: 400 });

  try {
    const db = getAdminFirestore();
    const projectRef = db.collection("projects").doc(projectId);
    const projectSnapshot = await projectRef.get();
    if (!projectSnapshot.exists || projectSnapshot.data()?.ownerUid !== uid) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }
    const analysisSnapshot = await projectRef.collection("analyses").doc("current").get();
    const analysis = analysisSnapshot.data();
    const responseSnapshots = includeClientAnswers
      ? await db.collection("clientResponses").where("projectId", "==", projectId).limit(50).get()
      : null;
    const clientResponses = responseSnapshots?.docs.filter((snapshot) => snapshot.data().ownerUid === uid).map((snapshot) => serializeResponse(snapshot.id, snapshot.data())) ?? [];
    let revisionFeedback = "";
    if (revisionProposalId) {
      const previous = await projectRef.collection("proposals").doc(revisionProposalId).get();
      if (!previous.exists || previous.data()?.ownerUid !== uid || previous.data()?.status !== "changes_requested") {
        return NextResponse.json({ error: "That proposal has no pending client feedback." }, { status: 409 });
      }
      revisionFeedback = String(previous.data()?.feedback ?? "");
    }
    const proposal = await generateProposalDraft({
      brief,
      analysisSummary: analysis?.ownerUid === uid && typeof analysis.analysis?.summary === "string" ? analysis.analysis.summary : "",
      confirmed: analysis?.ownerUid === uid && Array.isArray(analysis.analysis?.confirmed)
        ? analysis.analysis.confirmed.flatMap((item: unknown) => item && typeof item === "object" && "requirement" in item && typeof item.requirement === "string" ? [item.requirement] : []) : [],
      openQuestions: analysis?.ownerUid === uid ? extractOpenQuestions(analysis.analysis) : [],
      clientResponses,
      revisionFeedback,
    });
    const latest = await projectRef.collection("proposals").orderBy("version", "desc").limit(1).get();
    const version = (latest.docs[0]?.data().version ?? 0) + 1;
    const proposalRef = projectRef.collection("proposals").doc();
    const now = Timestamp.now();
    await proposalRef.create({ ...proposal, projectId, ownerUid: uid, version, status: "draft", feedback: null, createdAt: now, updatedAt: now, publishedAt: null, decidedAt: null });
    return NextResponse.json({ proposal: serializeProposal(proposalRef.id, { ...proposal, version, status: "draft", createdAt: now, updatedAt: now }, projectId) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Proposal generation failed", error instanceof Error ? error.name : "unknown error");
    const message = error instanceof Error && error.message === "Gemini is not configured."
      ? "Gemini is not configured on the server yet."
      : "Clario could not draft this proposal. Please try again.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

function extractOpenQuestions(value: unknown): string[] {
  if (!value || typeof value !== "object") return [];
  const analysis = value as Record<string, unknown>;
  return (["unclear", "missing"] as const).flatMap((category) => {
    const items = analysis[category];
    return Array.isArray(items) ? items.flatMap((item) =>
      item && typeof item === "object" && "question" in item && typeof item.question === "string" && item.question.trim()
        ? [`${category === "unclear" ? "Needs detail" : "Missing information"}: ${item.question.trim()}`] : [],
    ) : [];
  }).slice(0, 40);
}
