"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { changeCost, phaseHours, progressOf, rupees, type Change, type Phase, type Task } from "@/lib/plan-types";
import { PhasePrompt } from "./phase-prompt";
import { ProjectPicker, usePlanApi } from "./use-plan";

const field = "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800";

export function Planner() {
  return <ProjectPicker title="Project planner">{(id) => <Plan projectId={id} />}</ProjectPicker>;
}

function Plan({ projectId }: { projectId: string }) {
  const { user, call } = usePlanApi(projectId);
  const [phases, setPhases] = useState<Phase[] | null>(null);
  const [dirty, setDirty] = useState(false);
  const [revision, setRevision] = useState(0);
  const [rate, setRate] = useState(0);
  const [changes, setChanges] = useState<Change[]>([]);
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    void call("GET")
      .then((r) => { setPhases(r.phases); setRevision(r.revision); setRate(r.rate); setChanges(r.changes); setDirty(!r.saved); })
      .catch((e: Error) => setMessage(e.message));
    // Load once per project and signed-in user.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, user]);

  if (!phases) return <p className="text-sm text-slate-500">{message || "Loading…"}</p>;

  const change = (next: Phase[]) => { setPhases(next); setDirty(true); setMessage(""); };
  const edit = (id: string, patch: Partial<Phase>) => change(phases.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const planned = phases.reduce((sum, p) => sum + phaseHours(p), 0) * rate;
  const approved = changes.filter((c) => c.status === "approved");
  const extra = approved.reduce((sum, c) => sum + (c.hours ?? 0) * (c.rate ?? 0), 0);
  const allTasks = phases.flatMap((p) => p.tasks);
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage("");
    try { await action(); } catch (e) { setMessage((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">Progress: {progressOf(phases)}%</p>
      <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
        <label className="block">Hourly rate (₹)
          <input type="number" min="0" value={rate || ""} onChange={(e) => { setRate(Number(e.target.value)); setDirty(true); }} className={`${field} ml-2 w-32`} />
        </label>
        <p>Planned work: {rupees(planned)}</p>
        {approved.map((c) => <p key={c.id} className="break-words">Approved change, {c.request.slice(0, 60)}: {changeCost(c)}</p>)}
        <p className="font-semibold">Project estimate: {rupees(planned + extra)}</p>
        <p className="text-xs text-slate-500">An estimate for you to review, not a final charge. Clients see only approved change costs.</p>
      </div>
      {phases.map((phase) => (
        <section key={phase.id} className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex gap-2">
            <input aria-label="Phase name" value={phase.title} onChange={(e) => edit(phase.id, { title: e.target.value })} className={`${field} flex-1 font-semibold`} />
            <Button variant="outline" onClick={() => change(phases.filter((p) => p.id !== phase.id))}>Remove phase</Button>
          </div>
          {phase.acknowledged && <p className="text-xs text-emerald-700">Acknowledged by the client</p>}
          {!phase.changeId && <p className="text-xs text-slate-500">{phaseHours(phase)} hours · {rupees(phaseHours(phase) * rate)}</p>}
          {phase.tasks.map((task) => {
            const update = (patch: Partial<Task>) => edit(phase.id, { tasks: phase.tasks.map((t) => (t.id === task.id ? { ...t, ...patch } : t)) });
            return (
              <div key={task.id} className="flex flex-wrap gap-2">
                <input aria-label="Task" value={task.title} onChange={(e) => update({ title: e.target.value })} className={`${field} min-w-0 flex-1`} />
                {!phase.changeId && <input aria-label="Estimated hours" type="number" min="0" placeholder="Hours" value={task.hours ?? ""} onChange={(e) => update({ hours: e.target.value ? Number(e.target.value) : undefined })} className={`${field} w-24`} />}
                <select aria-label="Depends on" value={task.after ?? ""} onChange={(e) => update({ after: e.target.value || undefined })} className={`${field} max-w-44`}>
                  <option value="">No dependency</option>
                  {allTasks.filter((t) => t.id !== task.id).map((t) => <option key={t.id} value={t.id}>After: {t.title || "Untitled task"}</option>)}
                </select>
                <select aria-label="Task status" value={task.status} onChange={(e) => update({ status: e.target.value as Task["status"] })} className={field}>
                  <option value="pending">Pending</option>
                  <option value="in_progress">In progress</option>
                  <option value="done">Completed</option>
                </select>
                <Button variant="outline" aria-label="Remove task" onClick={() => edit(phase.id, { tasks: phase.tasks.filter((t) => t.id !== task.id) })}>×</Button>
              </div>
            );
          })}
          <Button variant="outline" onClick={() => edit(phase.id, { tasks: [...phase.tasks, { id: crypto.randomUUID(), title: "", status: "pending" }] })}>Add task</Button>
          <PhasePrompt disabled={dirty} generate={async () => (await call("POST", { action: "prompt", phaseId: phase.id })).prompt} />
        </section>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => change([...phases, { id: crypto.randomUUID(), title: "", tasks: [] }])}>Add phase</Button>
        <Button disabled={busy || !dirty} onClick={() => void run(async () => {
          const r = await call("PUT", { phases, revision, rate });
          setPhases(r.phases); setRevision(r.revision); setDirty(false); setMessage("Plan saved.");
        })}>Save plan</Button>
        <Button variant="outline" disabled={busy || dirty} onClick={() => void run(async () => {
          setUrl((await call("POST", { action: "link" })).url);
          setMessage("Send this link to your client. Older progress links no longer work.");
        })}>New client progress link</Button>
      </div>
      {message && <p role="status" className="text-sm text-slate-600">{message}</p>}
      {url && <input readOnly aria-label="Client progress link" value={url} onFocus={(e) => e.target.select()} className={`${field} w-full`} />}
    </div>
  );
}
