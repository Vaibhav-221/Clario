"use client";

import { useEffect, useState } from "react";
import { isComplete, type Change, type Comment, type Phase } from "@/lib/plan-types";
import { ClientChanges } from "./client-changes";
import { Thread } from "./thread";

type View = { projectName: string; clientName: string; phases: Phase[]; comments: Comment[]; changes: Change[]; progress: number };
const statusText = { pending: "Pending", in_progress: "In progress", done: "Completed" };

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

  useEffect(() => {
    void request().then(setView).catch((e: Error) => setError(e.message));
    // Load once per link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <main className="min-h-screen bg-[#111] px-4 py-10 text-[#f5f5f0]">
      <div className="mx-auto max-w-2xl space-y-4">
        {!view ? <p>{error || "Loading progress…"}</p> : (
          <>
            <h1 className="text-2xl font-semibold">{view.projectName}</h1>
            <p className="text-sm text-neutral-400">Hi {view.clientName}, the work is {view.progress}% complete.</p>
            <progress value={view.progress} max={100} className="w-full accent-orange-500" />
            {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
            {view.phases.map((phase) => (
              <section key={phase.id} className="rounded-xl border border-[#333] bg-[#1c1c1c] p-4">
                <h2 className="font-semibold">{phase.title}</h2>
                <ul className="mt-2 space-y-1 text-sm text-neutral-300">
                  {phase.tasks.map((t) => <li key={t.id}>{t.title} · {statusText[t.status]}</li>)}
                </ul>
                {isComplete(phase) && (phase.acknowledged
                  ? <p className="mt-3 text-sm text-emerald-400">You acknowledged this milestone.</p>
                  : <button type="button" onClick={() => void act({ action: "ack", phaseId: phase.id }).catch((e: Error) => setError(e.message))} className="mt-3 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-[#111]">Acknowledge milestone</button>)}
                <Thread
                  comments={view.comments.filter((c) => c.phaseId === phase.id)}
                  onSend={(text) => act({ action: "comment", phaseId: phase.id, text })}
                />
              </section>
            ))}
            <ClientChanges changes={view.changes} onSend={act} />
          </>
        )}
      </div>
    </main>
  );
}
