import { hashClientToken, isClientToken, readJsonBody } from "@/lib/client-requirements";
import { getAdminFirestore, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { newComment } from "@/lib/plan";
import { isComplete, progressOf, type Phase } from "@/lib/plan-types";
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
  return { db, ref: doc.ref, data: doc.data() };
}

const view = (data: FirebaseFirestore.DocumentData) => ({
  projectName: data.projectName,
  clientName: data.clientName,
  phases: data.phases,
  comments: data.comments ?? [],
  progress: progressOf(data.phases),
});

export async function GET(_request: Request, context: Context) {
  const access = await load(context);
  return access ? json(view(access.data)) : unavailable();
}

// { action: "ack", phaseId } or { action: "comment", phaseId, text }
export async function POST(request: Request, context: Context) {
  const body = (await readJsonBody(request, 8_192)) as { action?: unknown; phaseId?: unknown; text?: unknown } | null;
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
      return view({ ...current, phases });
    }
    const comment = newComment(current.phases, body?.phaseId, body?.text, "client");
    if (!comment || (current.comments?.length ?? 0) >= 200) return null;
    const comments = [...(current.comments ?? []), comment];
    transaction.update(access.ref, { comments });
    return view({ ...current, comments });
  });
  return result ? json(result) : json({ error: "That could not be saved." }, 400);
}
