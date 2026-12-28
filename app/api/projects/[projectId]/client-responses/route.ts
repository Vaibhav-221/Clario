import { NextResponse } from "next/server";
import { getAdminFirestore, isFirebaseAdminConfigured, verifyFirebaseIdToken } from "@/lib/firebase/admin";

export async function GET(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const match = request.headers.get("authorization")?.match(/^Bearer (.+)$/i);
  if (!match) return NextResponse.json({ error: "Sign in to view client responses." }, { status: 401 });
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json({ error: "Firebase server credentials are not configured." }, { status: 503 });
  }
  let uid: string;
  try {
    uid = await verifyFirebaseIdToken(match[1]);
  } catch {
    return NextResponse.json({ error: "Your session is invalid. Sign in again." }, { status: 401 });
  }

  const { projectId } = await params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(projectId)) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  try {
    const db = getAdminFirestore();
    const project = await db.collection("projects").doc(projectId).get();
    if (!project.exists || project.data()?.ownerUid !== uid) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }
    const snapshots = await db.collection("clientResponses")
      .where("projectId", "==", projectId)
      .limit(50)
      .get();
    const responses = snapshots.docs
      .map((snapshot) => {
        const data = snapshot.data();
        if (data.ownerUid !== uid) return null;
        return {
          id: snapshot.id,
          answers: Array.isArray(data.answers) ? data.answers.flatMap((answer) => {
            if (!answer || typeof answer !== "object") return [];
            const questionId = typeof answer.questionId === "string"
              ? answer.questionId
              : typeof answer.id === "string" ? answer.id : null;
            if (!questionId || typeof answer.category !== "string" ||
              typeof answer.prompt !== "string" || typeof answer.answer !== "string") return [];
            return [{ questionId, category: answer.category, prompt: answer.prompt, answer: answer.answer }];
          }) : [],
          submittedAt: data.submittedAt?.toDate?.().toISOString() ?? null,
        };
      })
      .filter((response): response is NonNullable<typeof response> => response !== null)
      .sort((left, right) => (right.submittedAt ?? "").localeCompare(left.submittedAt ?? ""));
    return NextResponse.json({ responses }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Client responses load failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "Clario could not load client responses." }, { status: 503 });
  }
}
