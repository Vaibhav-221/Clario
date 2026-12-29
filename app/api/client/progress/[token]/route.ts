import { Timestamp } from "firebase-admin/firestore";
import { hashClientToken, isClientToken, readJsonBody } from "@/lib/client-requirements";
import { getAdminFirestore, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { decideChange, requestChange, resubmitChange } from "@/lib/changes";
import { newComment } from "@/lib/plan";
import { addDays, isComplete, progressOf, type Change, type Phase } from "@/lib/plan-types";
import { json } from "@/lib/proposal";

type Context = { params: Promise<{ token: string }> };
const unavailable = () => json({ error: "This link is invalid or expired." }, 404);

async function load({ params }: Context) {
  const { token } = await params;
  if (!isClientToken(token) || !isFirebaseAdminConfigured()) return null;
  const db = getAdminFirestore();
  const found = await db.collection("plans").where("tokenHash", "==", hashClientToken(token)).limit(1).get();
  const doc = found.docs[0];
  if (!doc || !(doc.data().expiresAt?.toMillis() > Date.now())) return null;
  const project = (await db.collection("projects").doc(doc.data().projectId).get()).data();
  return { db, ref: doc.ref, data: doc.data(), deadline: String(project?.deadline ?? "") };
}

const view = (data: FirebaseFirestore.DocumentData, deadline: string) => ({
  deadline,
  projectName: data.projectName,
  clientName: data.clientName,
  phases: (data.phases as Phase[]).map((phase) => ({
    ...phase,
    tasks: phase.tasks.map(({ id, title, status }) => ({ id, title, status })),
  })),
  comments: data.comments ?? [],
  changes: data.changes ?? [],
  progress: progressOf(data.phases),
});

export async function GET(_request: Request, context: Context) {
  const access = await load(context);
  return access ? json(view(access.data, access.deadline)) : unavailable();
}

export async function POST(request: Request, context: Context) {
  const body = (await readJsonBody(request, 8_192)) as { action?: unknown; phaseId?: unknown; text?: unknown; changeId?: unknown; version?: unknown } | null;
  const access = await load(context);
  if (!access) return unavailable();

  const result = await access.db.runTransaction(async (transaction) => {
    const current = (await transaction.get(access.ref)).data();
    if (!current || current.tokenHash !== access.data.tokenHash) return null;
    if (body?.action === "ack") {
      const phases = (current.phases as Phase[]).map((p) =>
        p.id === body.phaseId && isComplete(p) ? { ...p, acknowledged: true } : p,
      );
      transaction.update(access.ref, { phases });
      return view({ ...current, phases }, access.deadline);
    }
    if (body?.action === "request") {
      const changes = requestChange(current.changes ?? [], body.text);
      if (!changes) return null;
      transaction.update(access.ref, { changes });
      return view({ ...current, changes }, access.deadline);
    }
    if (body?.action === "resubmit") {
      const changes = resubmitChange(current.changes ?? [], body.changeId, body.text);
      if (!changes) return null;
      transaction.update(access.ref, { changes });
      return view({ ...current, changes }, access.deadline);
    }
    if (body?.action === "approve" || body?.action === "reject") {
      const decided = decideChange(current.changes ?? [], current.phases, body.changeId, body.version, body.action === "approve");
      if (!decided) return null;
      const projectRef = access.db.collection("projects").doc(current.projectId);
      let deadline = String((await transaction.get(projectRef)).data()?.deadline ?? "");
      const days = (current.changes as Change[]).find((item) => item.id === body.changeId)?.days ?? 0;
      if (body.action === "approve" && deadline && days > 0) deadline = addDays(deadline, days);
      transaction.update(access.ref, { ...decided, revision: (current.revision ?? 0) + 1 });
      if (body.action === "approve") {
        transaction.update(projectRef, {
          deadline,
          progress: progressOf(decided.phases),
          status: "In Progress",
          updatedAt: Timestamp.now(),
        });
      }
      return view({ ...current, ...decided }, deadline);
    }
    const comment = newComment(current.phases, body?.phaseId, body?.text, "client");
    if (!comment || (current.comments?.length ?? 0) >= 200) return null;
    const comments = [...(current.comments ?? []), comment];
    transaction.update(access.ref, { comments });
    return view({ ...current, comments }, access.deadline);
  });
  return result ? json(result) : json({ error: "That could not be saved. Reload the page and try again." }, 400);
}
