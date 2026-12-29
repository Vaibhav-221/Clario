"use client";

import { useState } from "react";
import { changeCost, changeLabels, type Change } from "@/lib/plan-types";

export function ClientChanges({ changes, onSend }: { changes: Change[]; onSend: (body: unknown) => Promise<void> }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const send = async (body: unknown) => {
    setBusy(true);
    setError("");
    try {
      await onSend(body);
      if ((body as { action: string }).action === "request") setText("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3 rounded-xl border border-[#333] bg-[#1c1c1c] p-4 text-sm">
      <h2 className="text-base font-semibold">Scope changes</h2>
      {changes.map((change) => (
        <article key={change.id} className="space-y-1 border-b border-[#333] pb-3">
          <p className="whitespace-pre-wrap break-words">{change.request}</p>
          <p className="text-neutral-400">{changeLabels[change.status]}</p>
          {change.hours !== undefined && <p>{change.hours} hours · {changeCost(change)} · {change.days} extra days</p>}
          {change.note && <p className="text-neutral-300">{change.note}</p>}
          {change.status === "needs_changes" && <Revise change={change} busy={busy} onSend={send} />}
          {change.status === "quoted" && (
            <div className="flex gap-2 pt-1">
              <button type="button" disabled={busy} onClick={() => void send({ action: "approve", changeId: change.id, version: change.version })} className="rounded-lg bg-orange-500 px-4 py-2 font-semibold text-[#111] disabled:opacity-50">Approve change</button>
              <button type="button" disabled={busy} onClick={() => void send({ action: "reject", changeId: change.id, version: change.version })} className="rounded-lg border border-[#555] px-4 py-2 disabled:opacity-50">Reject</button>
            </div>
          )}
        </article>
      ))}
      <textarea aria-label="New change request" rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Need something new or different? Describe it here." className="w-full rounded-lg border border-[#383838] bg-[#151515] p-3" />
      <button type="button" disabled={busy || !text.trim()} onClick={() => void send({ action: "request", text })} className="rounded-lg border border-[#555] px-4 py-2 disabled:opacity-50">Request change</button>
      {error && <p role="alert" className="text-rose-300">{error}</p>}
    </section>
  );
}

function Revise({ change, busy, onSend }: { change: Change; busy: boolean; onSend: (body: unknown) => Promise<void> }) {
  const [text, setText] = useState(change.request);
  return (
    <div className="space-y-2 pt-1">
      <textarea aria-label="Revised request" rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-lg border border-[#383838] bg-[#151515] p-3" />
      <button type="button" disabled={busy || !text.trim()} onClick={() => void onSend({ action: "resubmit", changeId: change.id, text })} className="rounded-lg bg-orange-500 px-4 py-2 font-semibold text-[#111] disabled:opacity-50">Send revised request</button>
    </div>
  );
}
