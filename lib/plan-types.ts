export type Task = { id: string; title: string; status: "pending" | "in_progress" | "done" };
export type Phase = { id: string; title: string; tasks: Task[]; acknowledged?: boolean };
export type Comment = { id: string; phaseId: string; from: "client" | "developer"; text: string; at: number };

export const isComplete = (phase: Phase) => phase.tasks.length > 0 && phase.tasks.every((t) => t.status === "done");

export function progressOf(phases: Phase[]) {
  const tasks = phases.flatMap((p) => p.tasks);
  return tasks.length ? Math.round((tasks.filter((t) => t.status === "done").length / tasks.length) * 100) : 0;
}
