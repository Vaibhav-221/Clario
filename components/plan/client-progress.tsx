"use client";

import { useEffect, useState } from "react";
import { formatDate, isComplete, phaseState, progressOf, statusLabels, type Change, type Comment, type Phase } from "@/lib/plan-types";
import { ClientChanges } from "./client-changes";
import { Thread } from "./thread";
import { useAutoRefresh } from "./use-plan";

type View = { projectName: string; clientName: string; phases: Phase[]; comments: Comment[]; changes: Change[]; progress: number; deadline: string };
const stateText = { done: "Completed", active: "In progress", upcoming: "Coming up" };
const card = "rounded-2xl border border-[#333] bg-[#1c1c1c] p-5";

export function ClientProgress({ token }: { token: string }) {
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState("");

  const request = async (body?: unknown) => {
    const response = await fetch(`/api/client/progress/${encodeURIComponent(token)}`, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    return result as View;
  };
  const act = async (body: unknown) => setView(await request(body));
  const load = () => {
    void request()
      .then((next) => { setView(next); setError(""); })
      .catch((e: Error) => setError(e.message));
  };
  // Load once per link.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [token]);
  useAutoRefresh(load);

  if (!view) return <main className="min-h-screen bg-[#111] px-4 py-10 text-center text-[#f5f5f0]">{error || "Loading progress…"}</main>;

  const quotes = view.changes.filter((c) => c.status === "quoted").length;
  const returned = view.changes.filter((c) => c.status === "needs_changes").length;
  const toAcknowledge = view.phases.filter((p) => isComplete(p) && !p.acknowledged).length;
  const tasks = view.phases.flatMap((p) => p.tasks);
  const completedTaskCount = view.phases.reduce((sum, phase) => sum + (isComplete(phase) ? phase.tasks.length : phase.tasks.filter((task) => task.status === "done").length), 0);
  const stats = [
    ["Milestones", `${view.phases.filter(isComplete).length} of ${view.phases.length}`],
    ["Tasks", `${completedTaskCount} of ${tasks.length}`],
    ["Expected delivery", view.deadline ? formatDate(view.deadline) : "Not set"],
  ];

  return (
    <main className="min-h-screen bg-[#111] px-4 py-10 text-[#f5f5f0]">
      <div className="mx-auto max-w-3xl space-y-5">
        <header className={card}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-orange-400">Project progress</p>
          <div className="mt-2 flex items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold">{view.projectName}</h1>
              <p className="text-sm text-neutral-400">Hi {view.clientName}, here is where things stand.</p>
            </div>
            <p className="text-4xl font-semibold">{view.progress}%</p>
          </div>
          <progress aria-label="Overall progress" value={view.progress} max={100} className="mt-3 w-full accent-orange-500" />
          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            {stats.map(([label, value]) => (
              <div key={label} className="rounded-xl border border-[#333] bg-[#151515] p-3">
                <dt className="text-[10px] uppercase tracking-wider text-neutral-400">{label}</dt>
                <dd className="mt-1 text-sm font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </header>
        {quotes + returned + toAcknowledge > 0 && (
          <div className="rounded-2xl border border-orange-500 bg-[#1c1c1c] p-4 text-sm">
            <p className="font-semibold">Waiting for you</p>
            <ul className="mt-1 text-neutral-300">
              {toAcknowledge > 0 && <li>Completed milestones to acknowledge: {toAcknowledge}</li>}
              {quotes > 0 && <li>Change estimates to approve or reject: {quotes}</li>}
              {returned > 0 && <li>Change requests to revise: {returned}</li>}
            </ul>
          </div>
        )}
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
        <ol className="space-y-4 border-l border-[#333] pl-4">
          {view.phases.map((phase) => (
            <li key={phase.id} className={card}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">{phase.title}</h2>
                <span className="rounded-full border border-[#444] px-3 py-1 text-xs">{stateText[phaseState(phase)]}</span>
              </div>
              {phase.due && <p className="mt-1 text-xs text-neutral-400">Due {formatDate(phase.due)}</p>}
              <progress aria-label={`${phase.title} progress`} value={progressOf([phase])} max={100} className="mt-3 w-full accent-orange-500" />
              <ul className="mt-2 space-y-1 text-sm text-neutral-300">
                {phase.tasks.map((t) => (
                  <li key={t.id} className="flex justify-between gap-3">
                    <span>{phase.completed || t.status === "done" ? "✓" : "○"} {t.title}</span>
                    <span className="shrink-0 text-neutral-500">{phase.completed ? "Completed" : statusLabels[t.status]}</span>
                  </li>
                ))}
              </ul>
              {isComplete(phase) && (phase.acknowledged
                ? <p className="mt-3 text-sm text-emerald-400">You acknowledged this milestone.</p>
                : <button type="button" onClick={() => void act({ action: "ack", phaseId: phase.id }).catch((e: Error) => setError(e.message))} className="mt-3 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-[#111]">Acknowledge milestone</button>)}
              <Thread
                comments={view.comments.filter((c) => c.phaseId === phase.id)}
                onSend={(text) => act({ action: "comment", phaseId: phase.id, text })}
              />
            </li>
          ))}
        </ol>
        <ClientChanges changes={view.changes} onSend={act} />
      </div>
    </main>
  );
}
