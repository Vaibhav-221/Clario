import { NextResponse } from "next/server";
import { Timestamp } from "firebase-admin/firestore";
import { hashClientToken, isClientToken, MAX_CLIENT_ANSWER_LENGTH, readJsonBody, type ClientQuestion } from "@/lib/client-requirements";
import { getAdminFirestore, isFirebaseAdminConfigured } from "@/lib/firebase/admin";

const noStore = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

function readQuestions(value: unknown): ClientQuestion[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 40) return [];
  return value.filter((question): question is ClientQuestion =>
    Boolean(question && typeof question === "object" &&
      "id" in question && typeof question.id === "string" &&
      "category" in question && (question.category === "unclear" || question.category === "missing") &&
      "prompt" in question && typeof question.prompt === "string"),
  );
}

async function loadAccess(token: string) {
  if (!isClientToken(token)) return { error: "invalid" as const };
  if (!isFirebaseAdminConfigured()) return { error: "unavailable" as const };
  const db = getAdminFirestore();
  const ref = db.collection("clientAccess").doc(hashClientToken(token));
  const snapshot = await ref.get();
  if (!snapshot.exists) return { error: "invalid" as const };
  const data = snapshot.data()!;
  if (data.revokedAt) return { error: "revoked" as const };
  if (!(data.expiresAt instanceof Timestamp) || data.expiresAt.toMillis() <= Date.now()) return { error: "expired" as const };
  return { ref, data, questions: readQuestions(data.questions) };
}

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  try {
    const access = await loadAccess(token);
    if ("error" in access) {
      const status = access.error === "unavailable" ? 503 : access.error === "invalid" ? 404 : 410;
      return NextResponse.json({ error: access.error === "unavailable" ? "This form is temporarily unavailable." : "This client form link is invalid, expired, or revoked." }, { status, headers: noStore });
    }
    if (!access.questions.length) return NextResponse.json({ error: "This client form is not available." }, { status: 404, headers: noStore });
    return NextResponse.json({
      status: access.data.submittedAt ? "submitted" : "open",
      projectName: String(access.data.projectName ?? "Project").slice(0, 80),
      clientName: String(access.data.clientName ?? "Client").slice(0, 80),
      questions: access.questions,
    }, { headers: noStore });
  } catch (error) {
    console.error("Client form load failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "This client form is temporarily unavailable." }, { status: 503, headers: noStore });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const body = await readJsonBody(request, 32_768);
  const submittedAnswers = body && typeof body === "object" && "answers" in body ? body.answers : undefined;
  if (!Array.isArray(submittedAnswers) || submittedAnswers.length === 0 || submittedAnswers.length > 40) {
    return NextResponse.json({ error: "Answer each clarification question before submitting." }, { status: 400, headers: noStore });
  }
  const answers = new Map<string, string>();
  for (const item of submittedAnswers) {
    if (!item || typeof item !== "object" || !("questionId" in item) || !("answer" in item) ||
      typeof item.questionId !== "string" || typeof item.answer !== "string") {
      return NextResponse.json({ error: "One or more answers are invalid." }, { status: 400, headers: noStore });
    }
    const answer = item.answer.trim();
    if (!answer || answer.length > MAX_CLIENT_ANSWER_LENGTH || answers.has(item.questionId)) {
      return NextResponse.json({ error: "Each answer must be between 1 and 2,000 characters." }, { status: 400, headers: noStore });
    }
    answers.set(item.questionId, answer);
  }

  try {
    const access = await loadAccess(token);
    if ("error" in access) {
      const status = access.error === "unavailable" ? 503 : access.error === "invalid" ? 404 : 410;
      return NextResponse.json({ error: "This client form link is invalid, expired, or revoked." }, { status, headers: noStore });
    }
    if (access.questions.length !== answers.size || access.questions.some((question) => !answers.has(question.id))) {
      return NextResponse.json({ error: "Answer each clarification question before submitting." }, { status: 400, headers: noStore });
    }

    const db = getAdminFirestore();
    const responseRef = db.collection("clientResponses").doc();
    await db.runTransaction(async (transaction) => {
      const current = await transaction.get(access.ref);
      const data = current.data();
      if (!current.exists || !data || data.revokedAt || !(data.expiresAt instanceof Timestamp) || data.expiresAt.toMillis() <= Date.now()) {
        throw new Error("CLIENT_LINK_INACTIVE");
      }
      if (data.submittedAt) throw new Error("CLIENT_LINK_SUBMITTED");
      transaction.create(responseRef, {
        projectId: data.projectId,
        ownerUid: data.ownerUid,
        accessId: access.ref.id,
        answers: access.questions.map((question) => ({
          questionId: question.id,
          category: question.category,
          prompt: question.prompt,
          answer: answers.get(question.id),
        })),
        submittedAt: Timestamp.now(),
      });
      transaction.update(access.ref, { submittedAt: Timestamp.now(), responseId: responseRef.id });
    });
    return NextResponse.json({ submitted: true }, { headers: noStore });
  } catch (error) {
    if (error instanceof Error && error.message === "CLIENT_LINK_SUBMITTED") {
      return NextResponse.json({ error: "This form has already been submitted." }, { status: 409, headers: noStore });
    }
    if (error instanceof Error && error.message === "CLIENT_LINK_INACTIVE") {
      return NextResponse.json({ error: "This client form link is expired or revoked." }, { status: 410, headers: noStore });
    }
    console.error("Client form submission failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "Clario could not save these answers. Please try again." }, { status: 503, headers: noStore });
  }
}
