export type Task = { id: string; title: string; status: "pending" | "in_progress" | "done" };
export type Phase = { id: string; title: string; tasks: Task[]; acknowledged?: boolean };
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

export const isComplete = (phase: Phase) => phase.tasks.length > 0 && phase.tasks.every((t) => t.status === "done");

export function progressOf(phases: Phase[]) {
  const done = phases.flatMap((p) => (p.tasks.length ? p.tasks.map((t) => t.status === "done") : [false]));
  return done.length ? Math.floor((done.filter(Boolean).length / done.length) * 100) : 0;
}
