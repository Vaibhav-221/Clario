import { NextResponse } from "next/server";
import { Timestamp } from "firebase-admin/firestore";
import { CLIENT_LINK_TTL_MS, collectClientQuestions, createClientToken, hashClientToken } from "@/lib/client-requirements";
import { getAdminFirestore, isFirebaseAdminConfigured, verifyFirebaseIdToken } from "@/lib/firebase/admin";

async function getOwner(request: Request) {
  const match = request.headers.get("authorization")?.match(/^Bearer (.+)$/i);
  if (!match) return { error: NextResponse.json({ error: "Sign in to create a client form link." }, { status: 401 }) };
  if (!isFirebaseAdminConfigured()) {
    return { error: NextResponse.json({ error: "Firebase server credentials are not configured." }, { status: 503 }) };
  }
  try {
    return { uid: await verifyFirebaseIdToken(match[1]) };
  } catch {
    return { error: NextResponse.json({ error: "Your session is invalid. Sign in again." }, { status: 401 }) };
  }
}

const STANDARD_QUESTIONS = [
  { id: "standard-goals", category: "missing" as const, prompt: "What is the main goal of this project? Write \"not sure\" if you don't know yet." },
  { id: "standard-budget", category: "missing" as const, prompt: "What budget do you have in mind? Write \"not sure\" if you don't know yet." },
  { id: "standard-design", category: "missing" as const, prompt: "Do you have design preferences or example sites? Write \"not sure\" if you don't know yet." },
];

export async function GET(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const auth = await getOwner(request);
  if (!auth.uid) return auth.error;
  const { projectId } = await params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(projectId)) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  try {
    const links = await getAdminFirestore().collection("clientAccess").where("projectId", "==", projectId).get();
    const active = links.docs.some((link) => {
      const data = link.data();
      return data.ownerUid === auth.uid && !data.revokedAt && !data.submittedAt && data.expiresAt?.toMillis() > Date.now();
    });
    return NextResponse.json({ active }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Client form link check failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "Clario could not check the client form link." }, { status: 503 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const auth = await getOwner(request);
  if (!auth.uid) return auth.error;
  const { projectId } = await params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(projectId)) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  try {
    const db = getAdminFirestore();
    const projectRef = db.collection("projects").doc(projectId);
    const [projectSnapshot, analysisSnapshot] = await Promise.all([
      projectRef.get(),
      projectRef.collection("analyses").doc("current").get(),
    ]);
    if (!projectSnapshot.exists || projectSnapshot.data()?.ownerUid !== auth.uid) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }
    const analysis = analysisSnapshot.data();
    if (!analysis || analysis.ownerUid !== auth.uid || analysis.projectId !== projectId) {
      return NextResponse.json({ error: "Analyze this project before sharing clarification questions." }, { status: 409 });
    }
    const questions = [...collectClientQuestions(analysis.analysis).slice(0, 40 - STANDARD_QUESTIONS.length), ...STANDARD_QUESTIONS];

    const token = createClientToken();
    const tokenHash = hashClientToken(token);
    const expiresAt = Timestamp.fromMillis(Date.now() + CLIENT_LINK_TTL_MS);
    const links = await db.collection("clientAccess").where("projectId", "==", projectId).get();
    const batch = db.batch();
    for (const link of links.docs) {
      if (link.data().ownerUid === auth.uid && !link.data().revokedAt) {
        batch.update(link.ref, { revokedAt: Timestamp.now() });
      }
    }
    batch.create(db.collection("clientAccess").doc(tokenHash), {
      ownerUid: auth.uid,
      projectId,
      projectName: String(projectSnapshot.data()?.name ?? "Project").slice(0, 80),
      clientName: String(projectSnapshot.data()?.client ?? "Client").slice(0, 80),
      questions,
      createdAt: Timestamp.now(),
      expiresAt,
      revokedAt: null,
      submittedAt: null,
      responseId: null,
    });
    await batch.commit();

    const origin = new URL(request.url).origin;
    return NextResponse.json({
      url: `${origin}/client/requirements/${token}`,
      expiresAt: expiresAt.toDate().toISOString(),
      questionCount: questions.length,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Client form link creation failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "Clario could not create the client form link." }, { status: 503 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const auth = await getOwner(request);
  if (!auth.uid) return auth.error;
  const { projectId } = await params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(projectId)) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  try {
    const db = getAdminFirestore();
    const project = await db.collection("projects").doc(projectId).get();
    if (!project.exists || project.data()?.ownerUid !== auth.uid) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }
    const links = await db.collection("clientAccess").where("projectId", "==", projectId).get();
    const batch = db.batch();
    for (const link of links.docs) {
      if (link.data().ownerUid === auth.uid && !link.data().revokedAt) {
        batch.update(link.ref, { revokedAt: Timestamp.now() });
      }
    }
    await batch.commit();
    return NextResponse.json({ revoked: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Client form link revocation failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "Clario could not revoke the client form link." }, { status: 503 });
  }
}
