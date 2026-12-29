export type Task = { id: string; title: string; status: "pending" | "in_progress" | "done"; hours?: number; after?: string };
export type Phase = { id: string; title: string; tasks: Task[]; completed?: boolean; acknowledged?: boolean; changeId?: string; due?: string };
export type Comment = { id: string; phaseId: string; from: "client" | "developer"; text: string; at: number };

export type Change = {
  id: string;
  request: string;
  status: "requested" | "needs_changes" | "quoted" | "approved" | "rejected" | "declined";
  version: number;
  hours?: number;
  rate?: number;
  days?: number;
  note?: string;
  tasks?: string[];
};

export const changeLabels: Record<Change["status"], string> = {
  requested: "Waiting for an estimate",
  needs_changes: "Sent back for changes",
  quoted: "Waiting for client approval",
  approved: "Approved and added to the plan",
  rejected: "Rejected by the client",
  declined: "Declined by the developer",
};

export const statusLabels: Record<Task["status"], string> = { pending: "Pending", in_progress: "In progress", done: "Completed" };

export const changeCost = (change: Change) => rupees((change.hours ?? 0) * (change.rate ?? 0));

export const isComplete = (phase: Phase) => phase.completed ?? (phase.tasks.length > 0 && phase.tasks.every((t) => t.status === "done"));
export const phaseHours = (phase: Phase) => (phase.changeId ? 0 : phase.tasks.reduce((sum, t) => sum + (t.hours ?? 0), 0));
export const rupees = (amount: number) => `₹${Math.round(amount).toLocaleString("en-IN")}`;
export const phaseState = (phase: Phase) =>
  isComplete(phase) ? "done" : phase.tasks.some((t) => t.status !== "pending") ? "active" : "upcoming";
export const isOverdue = (phase: Phase, today: string) => Boolean(phase.due && phase.due < today && !isComplete(phase));
export const formatDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(value.getTime())) return date;
  value.setUTCDate(value.getUTCDate() + Math.ceil(days));
  return value.toISOString().slice(0, 10);
}

export function progressOf(phases: Phase[]) {
  const done = phases.flatMap((p) => (p.tasks.length ? p.tasks.map((t) => p.completed === true || (p.completed === undefined && t.status === "done")) : [p.completed === true]));
  return done.length ? Math.floor((done.filter(Boolean).length / done.length) * 100) : 0;
}

export function dependencyProblem(phases: Phase[]): string | null {
  const tasks = new Map(phases.flatMap((p) => p.tasks).map((t) => [t.id, t]));
  for (const task of tasks.values()) {
    const seen = new Set([task.id]);
    for (let next = task.after; next; next = tasks.get(next)?.after) {
      if (seen.has(next)) return `"${task.title}" depends on itself through other tasks.`;
      seen.add(next);
    }
    const before = task.after ? tasks.get(task.after) : undefined;
    if (before && task.status !== "pending" && before.status !== "done") {
      return `Complete "${before.title}" before starting "${task.title}".`;
    }
  }
  return null;
}
