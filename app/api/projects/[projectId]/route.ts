import { NextResponse } from "next/server";
import { getAdminFirestore, isFirebaseAdminConfigured, verifyFirebaseIdToken } from "@/lib/firebase/admin";

const idPattern = /^[A-Za-z0-9_-]{1,128}$/;
type Context = { params: Promise<{ projectId: string }> };

async function deleteMatching(collectionName: string, projectId: string) {
  const db = getAdminFirestore();
  while (true) {
    const snapshot = await db.collection(collectionName).where("projectId", "==", projectId).limit(400).get();
    if (snapshot.empty) return;
    const batch = db.batch();
    snapshot.docs.forEach((document) => batch.delete(document.ref));
    await batch.commit();
  }
}

export async function DELETE(request: Request, { params }: Context) {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!isFirebaseAdminConfigured()) return NextResponse.json({ error: "Server credentials are not configured." }, { status: 503 });
  let uid: string;
  try { uid = await verifyFirebaseIdToken(token); }
  catch { return NextResponse.json({ error: "Your session is invalid. Sign in again." }, { status: 401 }); }
  const { projectId } = await params;
  if (!idPattern.test(projectId)) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  const db = getAdminFirestore();
  const projectRef = db.collection("projects").doc(projectId);
  try {
    const project = await projectRef.get();
    if (!project.exists || project.data()?.ownerUid !== uid) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    await Promise.all([
      deleteMatching("clientAccess", projectId),
      deleteMatching("clientResponses", projectId),
      deleteMatching("proposalAccess", projectId),
    ]);
    await db.recursiveDelete(projectRef);
    await db.collection("plans").doc(projectId).delete();
    return NextResponse.json({ deleted: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Project deletion failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "Clario could not delete this project. Please try again." }, { status: 503 });
  }
}
