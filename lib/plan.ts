import "server-only";

import { randomUUID } from "node:crypto";
import type { Comment, Phase } from "./plan-types";

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const id = (value: unknown) => (/^[A-Za-z0-9-]{1,40}$/.test(String(value)) ? String(value) : randomUUID());

export function cleanPhases(value: unknown): Phase[] {
  if (!Array.isArray(value)) return [];
  const phases: Phase[] = value.slice(0, 20).map((phase) => ({
    id: id(phase?.id),
    title: text(phase?.title, 120) || "Untitled phase",
    ...(phase?.changeId ? { changeId: id(phase.changeId) } : {}),
    ...(typeof phase?.completed === "boolean" ? { completed: phase.completed } : {}),
    ...(/^\d{4}-\d{2}-\d{2}$/.test(String(phase?.due)) ? { due: String(phase.due) } : {}),
    tasks: (Array.isArray(phase?.tasks) ? phase.tasks : []).slice(0, 40).map((task: Record<string, unknown>) => ({
      id: id(task?.id),
      title: text(task?.title, 200) || "Untitled task",
      status: task?.status === "done" || task?.status === "in_progress" ? task.status : "pending",
      ...(Number(task?.hours) > 0 ? { hours: Math.min(Number(task.hours), 10_000) } : {}),
      ...(typeof task?.after === "string" && task.after ? { after: id(task.after) } : {}),
    })),
  }));
  const known = new Set(phases.flatMap((p) => p.tasks.map((t) => t.id)));
  for (const task of phases.flatMap((p) => p.tasks)) {
    if (task.after && !known.has(task.after)) delete task.after;
  }
  return phases;
}

export function newComment(phases: Phase[], phaseId: unknown, value: unknown, from: Comment["from"]): Comment | null {
  const body = text(value, 1000);
  if (!body || !phases.some((p) => p.id === phaseId)) return null;
  return { id: randomUUID(), phaseId: String(phaseId), from, text: body, at: Date.now() };
}
