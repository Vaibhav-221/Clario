export type Task = { id: string; title: string; status: "pending" | "in_progress" | "done" };
export type Phase = { id: string; title: string; tasks: Task[]; acknowledged?: boolean };
export type Comment = { id: string; phaseId: string; from: "client" | "developer"; text: string; at: number };

export const isComplete = (phase: Phase) => phase.tasks.length > 0 && phase.tasks.every((t) => t.status === "done");

export function progressOf(phases: Phase[]) {
  const done = phases.flatMap((p) => (p.tasks.length ? p.tasks.map((t) => t.status === "done") : [false]));
  return done.length ? Math.floor((done.filter(Boolean).length / done.length) * 100) : 0;
}
