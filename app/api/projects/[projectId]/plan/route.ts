import { randomUUID } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { CLIENT_LINK_TTL_MS, createClientToken, hashClientToken, readJsonBody } from "@/lib/client-requirements";
import { getAdminFirestore, isFirebaseAdminConfigured, verifyFirebaseIdToken } from "@/lib/firebase/admin";
import { cleanPhases, newComment } from "@/lib/plan";
import { isComplete, progressOf, type Phase } from "@/lib/plan-types";
import { json } from "@/lib/proposal";

type Context = { params: Promise<{ projectId: string }> };

async function load(request: Request, { params }: Context) {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return json({ error: "Sign in first." }, 401);
  if (!isFirebaseAdminConfigured()) return json({ error: "Server credentials are not configured." }, 503);
  let uid: string;
  try {
    uid = await verifyFirebaseIdToken(token);
  } catch {
    return json({ error: "Your session is invalid. Sign in again." }, 401);
  }
  const { projectId } = await params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(projectId)) return json({ error: "Project not found." }, 404);
  const db = getAdminFirestore();
  const projectRef = db.collection("projects").doc(projectId);
  const project = (await projectRef.get()).data();
  if (project?.ownerUid !== uid) return json({ error: "Project not found." }, 404);
  const proposal = (await db.collection("proposals").doc(projectId).get()).data();
  if (proposal?.status !== "approved") return json({ error: "The client must approve the proposal first." }, 409);
  return { db, uid, projectId, projectRef, project, proposal, ref: db.collection("plans").doc(projectId) };
}

export async function GET(request: Request, context: Context) {
  const access = await load(request, context);
  if (access instanceof Response) return access;
  const saved = (await access.ref.get()).data();
  if (saved) return json({ phases: saved.phases, comments: saved.comments ?? [], saved: true });
  const phases: Phase[] = String(access.proposal.content?.phases ?? "")
    .split("\n")
    .map((line) => line.replace(/^\s*(?:(?:[-*•]|\d{1,2}[.)](?!\d))\s*)+/, "").trim())
    .filter(Boolean)
    .slice(0, 20)
    .map((title) => ({ id: randomUUID(), title, tasks: [] }));
  return json({ phases, comments: [], saved: false });
}

export async function PUT(request: Request, context: Context) {
  const access = await load(request, context);
  if (access instanceof Response) return access;
  const { db, ref, projectRef, project, uid, projectId } = access;
  const body = (await readJsonBody(request, 262_144)) as { phases?: unknown } | null;
  const phases = cleanPhases(body?.phases);
  if (!phases.length) return json({ error: "Add at least one phase." }, 400);

  const result = await db.runTransaction(async (transaction) => {
    const current = (await transaction.get(ref)).data();
    // Keep the client's acknowledgement only while that phase stays complete.
    const next = phases.map((phase) => {
      const before = (current?.phases as Phase[] | undefined)?.find((p) => p.id === phase.id);
      const unchanged = phase.tasks.every((task) => before?.tasks.some((old) => old.id === task.id));
      return { ...phase, acknowledged: isComplete(phase) && unchanged && Boolean(before?.acknowledged) };
    });
    const progress = progressOf(next);
    transaction.set(
      ref,
      {
        ownerUid: uid,
        projectId,
        projectName: String(project.name ?? "Project"),
        clientName: String(project.client ?? "Client"),
        phases: next,
        comments: current?.comments ?? [],
        updatedAt: Timestamp.now(),
      },
      { merge: true },
    );
    transaction.update(projectRef, { progress, status: progress === 100 ? "Completed" : "In Progress", updatedAt: Timestamp.now() });
    return next;
  });
  return json({ phases: result });
}

// { action: "link" } or { action: "comment", phaseId, text }
export async function POST(request: Request, context: Context) {
  const access = await load(request, context);
  if (access instanceof Response) return access;
  const { db, ref } = access;
  const body = (await readJsonBody(request, 8_192)) as { action?: unknown; phaseId?: unknown; text?: unknown } | null;

  if (body?.action === "link") {
    if (!(await ref.get()).exists) return json({ error: "Save the plan first." }, 409);
    const token = createClientToken();
    await ref.update({ tokenHash: hashClientToken(token), expiresAt: Timestamp.fromMillis(Date.now() + CLIENT_LINK_TTL_MS) });
    return json({ url: `${new URL(request.url).origin}/client/progress/${token}` });
  }

  const comments = await db.runTransaction(async (transaction) => {
    const current = (await transaction.get(ref)).data();
    const comment = current && newComment(current.phases, body?.phaseId, body?.text, "developer");
    if (!current || !comment || (current.comments?.length ?? 0) >= 300) return null;
    const next = [...(current.comments ?? []), comment];
    transaction.update(ref, { comments: next });
    return next;
  });
  return comments ? json({ comments }) : json({ error: "Could not add that reply." }, 400);
}
