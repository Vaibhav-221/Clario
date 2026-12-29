import "server-only";

import { randomUUID } from "node:crypto";
import type { Change, Phase } from "./plan-types";

const MAX_CHANGES = 30;
export const MAX_PHASES = 20;

const amount = (value: unknown, max: number) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 && number <= max ? number : null;
};

export function requestChange(changes: Change[], value: unknown): Change[] | null {
  const request = typeof value === "string" ? value.trim().slice(0, 1000) : "";
  if (!request || changes.length >= MAX_CHANGES) return null;
  return [...changes, { id: randomUUID(), request, status: "requested", version: 1 }];
}

export function resubmitChange(changes: Change[], changeId: unknown, value: unknown): Change[] | null {
  const change = changes.find((c) => c.id === changeId);
  const request = typeof value === "string" ? value.trim().slice(0, 1000) : "";
  if (!change || change.status !== "needs_changes" || !request) return null;
  const next: Change = { id: change.id, request, status: "requested", version: change.version + 1 };
  return changes.map((c) => (c.id === change.id ? next : c));
}

export function answerChange(changes: Change[], body: Record<string, unknown>): Change[] | null {
  const change = changes.find((c) => c.id === body.changeId);
  if (!change || !["requested", "needs_changes", "quoted"].includes(change.status)) return null;
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 1000) : "";
  let next: Change;
  if (body.action === "decline") {
    next = { ...change, status: "declined", note, version: change.version + 1 };
  } else if (body.action === "revise") {
    if (!note) return null;
    next = { id: change.id, request: change.request, status: "needs_changes", note, version: change.version + 1 };
  } else {
    const hours = amount(body.hours, 10_000);
    const rate = amount(body.rate, 1_000_000);
    const days = amount(body.days, 3650);
    const tasks = (typeof body.tasks === "string" ? body.tasks : "")
      .split("\n")
      .map((line) => line.trim().slice(0, 200))
      .filter(Boolean)
      .slice(0, 40);
    if (hours === null || rate === null || days === null || !hours || !tasks.length) return null;
    next = { ...change, status: "quoted", hours, rate, days, tasks, note, version: change.version + 1 };
  }
  return changes.map((c) => (c.id === change.id ? next : c));
}

export function decideChange(changes: Change[], phases: Phase[], changeId: unknown, version: unknown, approve: boolean) {
  const change = changes.find((c) => c.id === changeId);
  if (!change || change.status !== "quoted" || change.version !== version) return null;
  if (approve && phases.length >= MAX_PHASES) return null;
  const status: Change["status"] = approve ? "approved" : "rejected";
  const added: Phase = {
    id: randomUUID(),
    changeId: change.id,
    title: `Change: ${change.request.replace(/\s+/g, " ").slice(0, 100)}`,
    tasks: (change.tasks ?? []).map((title) => ({ id: randomUUID(), title, status: "pending" })),
  };
  return {
    changes: changes.map((c) => (c.id === change.id ? { ...change, status } : c)),
    phases: approve ? [...phases, added] : phases,
  };
}
