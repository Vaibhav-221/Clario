import { Timestamp } from "firebase-admin/firestore";
import { hashClientToken, isClientToken, readJsonBody } from "@/lib/client-requirements";
import { getAdminFirestore, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { cleanProposal, json } from "@/lib/proposal";

type Context = { params: Promise<{ token: string }> };
const unavailable = () => json({ error: "This link is invalid, expired or being revised." }, 404);

async function load({ params }: Context) {
  const { token } = await params;
  if (!isClientToken(token) || !isFirebaseAdminConfigured()) return null;
  const db = getAdminFirestore();
  const found = await db.collection("proposals").where("tokenHash", "==", hashClientToken(token)).limit(1).get();
  const doc = found.docs[0];
  const data = doc?.data();
  if (!data || data.status === "draft" || !(data.expiresAt?.toMillis() > Date.now())) return null;
  return { db, ref: doc.ref, data };
}

export async function GET(_request: Request, context: Context) {
  const access = await load(context);
  if (!access) return unavailable();
  const { data } = access;
  return json({
    projectName: data.projectName,
    clientName: data.clientName,
    content: cleanProposal(data.content),
    status: data.status,
    version: data.version,
  });
}

export async function POST(request: Request, context: Context) {
  const body = (await readJsonBody(request, 16_384)) as { decision?: unknown; comment?: unknown; version?: unknown } | null;
  const decision = body?.decision;
  const comment = typeof body?.comment === "string" ? body.comment.trim().slice(0, 2000) : "";
  if (decision !== "approve" && decision !== "changes") return json({ error: "Choose approve or request changes." }, 400);
  if (decision === "changes" && !comment) return json({ error: "Say what needs to change." }, 400);
  const access = await load(context);
  if (!access) return unavailable();
  const { db, ref } = access;
  const status = decision === "approve" ? "approved" : "changes_requested";

  const saved = await db.runTransaction(async (transaction) => {
    const current = (await transaction.get(ref)).data();
    if (!current || current.status !== "sent" || current.version !== body!.version) return false;
    transaction.update(ref, { status, comment, decidedAt: Timestamp.now() });
    transaction.update(db.collection("projects").doc(current.projectId), {
      status: decision === "approve" ? "In Progress" : "Planning",
      updatedAt: Timestamp.now(),
    });
    return true;
  });
  return saved ? json({ status }) : json({ error: "This proposal changed. Reload the page." }, 409);
}
