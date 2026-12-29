"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { changeCost, changeLabels, type Change } from "@/lib/plan-types";

const field = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800";

type Send = (body: Record<string, unknown>) => Promise<void>;

export function DeveloperChanges({ changes, onSend }: { changes: Change[]; onSend: Send }) {
  return (
    <div className="space-y-3">
      {!changes.length && <p className="text-sm text-slate-500">No requests to show.</p>}
      {changes.map((change) => <ChangeCard key={change.id} change={change} onSend={onSend} />)}
    </div>
  );
}

function ChangeCard({ change, onSend }: { change: Change; onSend: Send }) {
  const [hours, setHours] = useState(String(change.hours ?? ""));
  const [rate, setRate] = useState(String(change.rate ?? ""));
  const [days, setDays] = useState(String(change.days ?? ""));
  const [tasks, setTasks] = useState((change.tasks ?? []).join("\n"));
  const [note, setNote] = useState(change.note ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const open = change.status === "requested" || change.status === "quoted" || change.status === "needs_changes";

  const send = async (action: "quote" | "decline" | "revise") => {
    setBusy(true);
    setError("");
    try {
      await onSend({ action, changeId: change.id, hours, rate, days, tasks, note });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
      <p className="whitespace-pre-wrap break-words font-medium">{change.request}</p>
      <p className="text-slate-500">{changeLabels[change.status]}</p>
      {change.hours !== undefined && <p className="text-slate-600">{change.hours} hours · {changeCost(change)} · {change.days} extra days</p>}
      {open && (
        <>
          <div className="grid gap-2 sm:grid-cols-3">
            <label>Extra hours<input type="number" min="0" value={hours} onChange={(e) => setHours(e.target.value)} className={field} /></label>
            <label>Hourly rate (₹)<input type="number" min="0" value={rate} onChange={(e) => setRate(e.target.value)} className={field} /></label>
            <label>Extra days<input type="number" min="0" value={days} onChange={(e) => setDays(e.target.value)} className={field} /></label>
          </div>
          <label className="block">Tasks, one per line<textarea rows={3} value={tasks} onChange={(e) => setTasks(e.target.value)} className={field} /></label>
          <label className="block">Note to client<input value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} className={field} /></label>
          <div className="flex gap-2">
            <Button disabled={busy} onClick={() => void send("quote")}>Send estimate</Button>
            <Button variant="outline" disabled={busy || !note.trim()} onClick={() => void send("revise")}>Needs changes</Button>
            <Button variant="outline" disabled={busy} onClick={() => void send("decline")}>Decline</Button>
          </div>
        </>
      )}
      {error && <p role="alert" className="text-rose-600">{error}</p>}
    </article>
  );
}
