import { Timestamp } from "firebase-admin/firestore";
import { CLIENT_LINK_TTL_MS, createClientToken, hashClientToken, readJsonBody } from "@/lib/client-requirements";
import { getAdminFirestore, isFirebaseAdminConfigured, verifyFirebaseIdToken } from "@/lib/firebase/admin";
import { cleanProposal, json } from "@/lib/proposal";
import { emptyProposal } from "@/lib/proposal-types";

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
  const project = await projectRef.get();
  if (project.data()?.ownerUid !== uid) return json({ error: "Project not found." }, 404);
  return { db, uid, projectId, projectRef, project: project.data()!, ref: db.collection("proposals").doc(projectId) };
}

export async function GET(request: Request, context: Context) {
  const access = await load(request, context);
  if (access instanceof Response) return access;
  const { ref, projectRef, db, projectId } = access;
  const saved = (await ref.get()).data();
  if (saved) {
    return json({ content: cleanProposal(saved.content), status: saved.status, comment: saved.comment ?? "" });
  }
  const analysis = (await projectRef.collection("analyses").doc("current").get()).data();
  if (analysis?.status !== "approved") return json({ error: "Approve the requirement analysis first." }, 409);

  const responses = await db.collection("clientResponses").where("projectId", "==", projectId).get();
  const latest = responses.docs
    .map((doc) => doc.data())
    .sort((a, b) => (b.submittedAt?.toMillis() ?? 0) - (a.submittedAt?.toMillis() ?? 0))[0];
  const confirmed: string[] = (analysis.analysis?.confirmed ?? []).map(
    (item: { requirement: string }) => `- ${item.requirement}`,
  );
  const answers: string[] = (latest?.answers ?? []).map(
    (item: { prompt: string; answer: string }) => `- ${item.prompt} ${item.answer}`,
  );
  const scope = [...confirmed, ...(answers.length ? ["", "Client clarifications:", ...answers] : [])].join("\n");
  return json({ content: { ...emptyProposal, scope }, status: "draft", comment: "" });
}

async function save(request: Request, context: Context, share: boolean) {
  const access = await load(request, context);
  if (access instanceof Response) return access;
  const { db, ref, projectRef, project, uid, projectId } = access;
  const body = await readJsonBody(request, 131_072);
  if (!body) return json({ error: "The request is invalid." }, 400);
  const content = cleanProposal((body as { content?: unknown }).content);
  if (share && (!content.scope || !content.timeline || !content.cost)) {
    return json({ error: "Add scope, timeline and cost before sending." }, 400);
  }
  const token = share ? createClientToken() : null;
  const status = share ? "sent" : "draft";

  const locked = await db.runTransaction(async (transaction) => {
    const current = (await transaction.get(ref)).data();
    if (current?.status === "approved") return true;
    transaction.set(ref, {
      ownerUid: uid,
      projectId,
      projectName: String(project.name ?? "Project"),
      clientName: String(project.client ?? "Client"),
      content,
      status,
      comment: share ? "" : (current?.comment ?? ""),
      version: (current?.version ?? 0) + 1,
      tokenHash: token ? hashClientToken(token) : (current?.tokenHash ?? null),
      expiresAt: token ? Timestamp.fromMillis(Date.now() + CLIENT_LINK_TTL_MS) : (current?.expiresAt ?? null),
      updatedAt: Timestamp.now(),
    });
    transaction.update(projectRef, { status: share ? "Pending Approval" : "Planning", updatedAt: Timestamp.now() });
    return false;
  });
  if (locked) return json({ error: "This proposal is approved and locked." }, 409);
  return json({ status, url: token ? `${new URL(request.url).origin}/client/proposal/${token}` : null });
}

export async function PUT(request: Request, context: Context) {
  return save(request, context, false);
}

export async function POST(request: Request, context: Context) {
  return save(request, context, true);
}
