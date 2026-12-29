export type Task = { id: string; title: string; status: "pending" | "in_progress" | "done"; hours?: number; after?: string };
export type Phase = { id: string; title: string; tasks: Task[]; acknowledged?: boolean; changeId?: string };
export type Comment = { id: string; phaseId: string; from: "client" | "developer"; text: string; at: number };

export type Change = {
  id: string;
  request: string;
  status: "requested" | "quoted" | "approved" | "rejected" | "declined";
  version: number;
  hours?: number;
  rate?: number;
  days?: number;
  note?: string;
  tasks?: string[];
};

export const changeLabels: Record<Change["status"], string> = {
  requested: "Waiting for an estimate",
  quoted: "Waiting for client approval",
  approved: "Approved and added to the plan",
  rejected: "Rejected by the client",
  declined: "Declined by the developer",
};

export const changeCost = (change: Change) => `₹${Math.round((change.hours ?? 0) * (change.rate ?? 0)).toLocaleString("en-IN")}`;

export const phaseHours = (phase: Phase) => (phase.changeId ? 0 : phase.tasks.reduce((sum, t) => sum + (t.hours ?? 0), 0));
export const rupees = (amount: number) => `₹${Math.round(amount).toLocaleString("en-IN")}`;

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

export const isComplete = (phase: Phase) => phase.tasks.length > 0 && phase.tasks.every((t) => t.status === "done");

export function progressOf(phases: Phase[]) {
  const done = phases.flatMap((p) => (p.tasks.length ? p.tasks.map((t) => t.status === "done") : [false]));
  return done.length ? Math.floor((done.filter(Boolean).length / done.length) * 100) : 0;
}
