"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { phaseHours, rupees, statusLabels, type Phase, type Task } from "@/lib/plan-types";
import { field } from "./ui";

type Props = {
  phase: Phase;
  index: number;
  total: number;
  allTasks: Task[];
  rate: number;
  onChange: (phase: Phase) => void;
  onRemove: () => void;
  onMove: (step: -1 | 1) => void;
  onMarkComplete: () => void;
  completionBusy: boolean;
};

export function PhaseEditor({ phase, index, total, allTasks, rate, onChange, onRemove, onMove, onMarkComplete, completionBusy }: Props) {
  const [open, setOpen] = useState(true);
  const done = phase.tasks.filter((t) => t.status === "done").length;
  const update = (id: string, patch: Partial<Task>) => onChange({ ...phase, completed: undefined, acknowledged: false, tasks: phase.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) });

  return (
    <article className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" aria-label={open ? "Collapse phase" : "Expand phase"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "▾" : "▸"}</Button>
        <input aria-label="Phase name" value={phase.title} placeholder="Phase name" onChange={(e) => onChange({ ...phase, title: e.target.value })} className={`${field} min-w-0 flex-1 font-semibold`} />
        <Button variant="outline" aria-label="Move phase up" disabled={index === 0} onClick={() => onMove(-1)}>↑</Button>
        <Button variant="outline" aria-label="Move phase down" disabled={index === total - 1} onClick={() => onMove(1)}>↓</Button>
        <Button variant="outline" aria-label="Remove phase" onClick={onRemove}>×</Button>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <span>{done}/{phase.tasks.length} tasks done</span>
        {!phase.changeId && <span>{phaseHours(phase)} h · {rupees(phaseHours(phase) * rate)}</span>}
        {phase.changeId && <span>Added by an approved scope change</span>}
        {phase.acknowledged && <span>Acknowledged by the client</span>}
        <Button variant={phase.completed ? "default" : "outline"} className="h-7 gap-1.5 px-2 text-[11px]" onClick={onMarkComplete} disabled={Boolean(phase.completed) || completionBusy}>{completionBusy ? "Saving…" : phase.completed ? "✓ Completed" : "Mark as completed"}</Button>
        <label className="flex items-center gap-2">Due
          <input type="date" value={phase.due ?? ""} onChange={(e) => onChange({ ...phase, due: e.target.value || undefined })} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800" />
        </label>
      </div>
      {open && (
        <>
          {phase.tasks.map((task) => (
            <div key={task.id} className="grid gap-2 rounded-lg border border-slate-200 bg-white p-2 sm:grid-cols-[1fr_5rem_8rem_auto]">
              <input aria-label="Task" value={task.title} placeholder="Task" onChange={(e) => update(task.id, { title: e.target.value })} className={field} />
              {phase.changeId ? <span /> : <input aria-label="Estimated hours" type="number" min="0" placeholder="Hours" value={task.hours ?? ""} onChange={(e) => update(task.id, { hours: e.target.value ? Number(e.target.value) : undefined })} className={field} />}
              <select aria-label="Task status" value={task.status} onChange={(e) => update(task.id, { status: e.target.value as Task["status"] })} className={field}>
                {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <Button variant="outline" aria-label="Remove task" onClick={() => onChange({ ...phase, tasks: phase.tasks.filter((t) => t.id !== task.id) })}>×</Button>
              <select aria-label="Depends on" value={task.after ?? ""} onChange={(e) => update(task.id, { after: e.target.value || undefined })} className={`${field} sm:col-span-4`}>
                <option value="">No dependency</option>
                {allTasks.filter((t) => t.id !== task.id).map((t) => <option key={t.id} value={t.id}>After: {t.title || "Untitled task"}</option>)}
              </select>
            </div>
          ))}
          <Button variant="outline" onClick={() => onChange({ ...phase, completed: undefined, acknowledged: false, tasks: [...phase.tasks, { id: crypto.randomUUID(), title: "", status: "pending" }] })}>Add task</Button>
        </>
      )}
    </article>
  );
}
