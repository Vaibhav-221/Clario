import { randomUUID } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { CLIENT_LINK_TTL_MS, createClientToken, hashClientToken, readJsonBody } from "@/lib/client-requirements";
import { getAdminFirestore, isFirebaseAdminConfigured, verifyFirebaseIdToken } from "@/lib/firebase/admin";
import { getApprovedProposal } from "@/lib/approved-proposal";
import { answerChange } from "@/lib/changes";
import { aiErrorMessage } from "@/lib/gemini/errors";
import { draftPlan } from "@/lib/gemini/plan-draft";
import { generateCodingPrompt } from "@/lib/gemini/prompt";
import { cleanPhases, newComment } from "@/lib/plan";
import { dependencyProblem, isComplete, progressOf, type Phase } from "@/lib/plan-types";
import { json } from "@/lib/proposal";
import { createRateLimiter } from "@/lib/rate-limit";
import { consumeAiCredit } from "@/lib/usage";

const isPromptLimited = createRateLimiter(5);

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
  const proposal = await getApprovedProposal(db, projectId);
  if (!proposal) return json({ error: "The client must approve the proposal first." }, 409);
  return { db, uid, projectId, projectRef, project, proposal, ref: db.collection("plans").doc(projectId) };
}

export async function GET(request: Request, context: Context) {
  const access = await load(request, context);
  if (access instanceof Response) return access;
  const saved = (await access.ref.get()).data();
  if (saved) return json({ phases: saved.phases, comments: saved.comments ?? [], changes: saved.changes ?? [], rate: saved.rate ?? 0, revision: saved.revision ?? 0, saved: true });
  const phases: Phase[] = String(access.proposal.phases)
    .split("\n")
    .map((line) => line.replace(/^\s*(?:(?:[-*•]|\d{1,2}[.)](?!\d))\s*)+/, "").trim())
    .filter(Boolean)
    .slice(0, 20)
    .map((title) => ({ id: randomUUID(), title, tasks: [] }));
  return json({ phases, comments: [], changes: [], rate: 0, revision: 0, saved: false });
}

export async function PUT(request: Request, context: Context) {
  const access = await load(request, context);
  if (access instanceof Response) return access;
  const { db, ref, projectRef, project, uid, projectId } = access;
  const body = (await readJsonBody(request, 262_144)) as { phases?: unknown; revision?: unknown; rate?: unknown } | null;
  const phases = cleanPhases(body?.phases);
  if (!phases.length) return json({ error: "Add at least one phase." }, 400);
  const problem = dependencyProblem(phases);
  if (problem) return json({ error: problem }, 400);
  const rate = Math.min(Math.max(Number(body?.rate) || 0, 0), 1_000_000);

  const result = await db.runTransaction(async (transaction) => {
    const current = (await transaction.get(ref)).data();
    const revision: number = current?.revision ?? 0;
    if (body?.revision !== revision) return null;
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
        revision: revision + 1,
        rate,
        updatedAt: Timestamp.now(),
      },
      { merge: true },
    );
    transaction.update(projectRef, { progress, status: progress === 100 ? "Completed" : "In Progress", updatedAt: Timestamp.now() });
    return { phases: next, revision: revision + 1 };
  });
  return result ? json(result) : json({ error: "The plan changed elsewhere. Reload the page, then edit again." }, 409);
}

export async function POST(request: Request, context: Context) {
  const access = await load(request, context);
  if (access instanceof Response) return access;
  const { db, ref } = access;
  const body = (await readJsonBody(request, 65_536)) as { action?: unknown; phaseId?: unknown; text?: unknown } & Record<string, unknown> | null;

  if (body?.action === "link") {
    if (!(await ref.get()).exists) return json({ error: "Save the plan first." }, 409);
    const token = createClientToken();
    await ref.update({ tokenHash: hashClientToken(token), expiresAt: Timestamp.fromMillis(Date.now() + CLIENT_LINK_TTL_MS) });
    return json({ url: `${new URL(request.url).origin}/client/progress/${token}` });
  }

  if (body?.action === "draft") {
    if (isPromptLimited(access.uid)) return json({ error: "Wait a minute before asking the AI again." }, 429);
    try {
      if (!(await consumeAiCredit(access.uid))) return json({ error: "Daily AI limit reached. Try again tomorrow." }, 429);
      return json({ phases: await draftPlan(String(access.project.name ?? "Project"), access.proposal) });
    } catch (error) {
      console.error("Plan drafting failed", error instanceof Error ? error.name : "unknown error");
      return json({ error: aiErrorMessage(error, "Clario couldn’t draft a plan right now. Please try again.") }, 503);
    }
  }

  if (body?.action === "prompt") {
    if (isPromptLimited(access.uid)) return json({ error: "Wait a minute before generating more prompts." }, 429);
    const phase = ((await ref.get()).data()?.phases as Phase[] | undefined)?.find((p) => p.id === body.phaseId);
    if (!phase) return json({ error: "Save the plan first." }, 409);
    try {
      if (!(await consumeAiCredit(access.uid))) return json({ error: "Daily AI limit reached. Try again tomorrow." }, 429);
      const prompt = await generateCodingPrompt({
        project: String(access.project.name ?? "Project"),
        scope: access.proposal.scope,
        exclusions: access.proposal.exclusions,
        phase: phase.title,
        tasks: phase.tasks.map((task) => task.title),
      });
      return json({ prompt });
    } catch (error) {
      console.error("Prompt generation failed", error instanceof Error ? error.name : "unknown error");
      return json({ error: aiErrorMessage(error, "Clario couldn’t generate a prompt right now. Please try again.") }, 503);
    }
  }

  if (body?.action === "quote" || body?.action === "decline" || body?.action === "revise") {
    const changes = await db.runTransaction(async (transaction) => {
      const current = (await transaction.get(ref)).data();
      const next = current && answerChange(current.changes ?? [], body);
      if (next) transaction.update(ref, { changes: next });
      return next;
    });
    return changes ? json({ changes }) : json({ error: "An estimate needs hours, rate, days and tasks. Sending back needs a note." }, 400);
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
