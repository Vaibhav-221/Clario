"use client";

import { useState } from "react";
import { changeCost, formatDate, isOverdue, phaseHours, phaseState, progressOf, rupees, type Change, type Phase } from "@/lib/plan-types";
import { Bar, Panel, Stat, Tabs } from "./ui";

const tabs = [["overview", "Overview"], ["timeline", "Timeline"], ["cost", "Cost"]] as const;
const stateText = { done: "Completed", active: "In progress", upcoming: "Not started" };

export function PlanInsights({ phases, changes, rate }: { phases: Phase[]; changes: Change[]; rate: number }) {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>("overview");
  const today = new Date().toLocaleDateString("en-CA");
  const tasks = phases.flatMap((p) => p.tasks);
  const done = new Set(tasks.filter((t) => t.status === "done").map((t) => t.id));
  const open = tasks.filter((t) => t.status !== "done");
  const ready = open.filter((t) => !t.after || done.has(t.after));
  const blocked = open.filter((t) => t.after && !done.has(t.after));
  const hours = phases.reduce((sum, p) => sum + phaseHours(p), 0);
  const approved = changes.filter((c) => c.status === "approved");
  const extra = approved.reduce((sum, c) => sum + (c.hours ?? 0) * (c.rate ?? 0), 0);
  const total = hours * rate + extra;
  const overdue = phases.filter((p) => isOverdue(p, today)).length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Progress" value={`${progressOf(phases)}%`} hint={`${done.size} of ${tasks.length} tasks done`} />
        <Stat label="Estimate" value={rupees(total)} hint={`${hours} planned hours`} />
        <Stat label="Ready to work" value={ready.length} hint={`${blocked.length} blocked`} />
        <Stat label="Overdue phases" value={overdue} hint={`${phases.length} phases in total`} />
      </div>
      <Panel title="Project insights" action={<Tabs items={tabs} active={tab} onChange={setTab} />}>
        {tab === "overview" && (
          <div className="space-y-4">
            {phases.map((p) => <Bar key={p.id} label={p.title || "Untitled phase"} percent={progressOf([p])} value={`${progressOf([p])}%`} />)}
            <div>
              <h3 className="text-xs font-semibold text-slate-800">Next up</h3>
              {ready.length ? (
                <ul className="mt-2 space-y-1 text-sm text-slate-600">{ready.slice(0, 6).map((t) => <li key={t.id}>{t.title || "Untitled task"}</li>)}</ul>
              ) : <p className="mt-2 text-xs text-slate-500">Nothing is ready to start.</p>}
            </div>
            {blocked.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-slate-800">Blocked</h3>
                <ul className="mt-2 space-y-1 text-sm text-slate-600">
                  {blocked.map((t) => <li key={t.id}>{t.title || "Untitled task"} waits for {tasks.find((b) => b.id === t.after)?.title || "another task"}</li>)}
                </ul>
              </div>
            )}
          </div>
        )}
        {tab === "timeline" && (
          <ol className="space-y-4 border-l border-slate-200 pl-4">
            {phases.map((p) => (
              <li key={p.id}>
                <p className="text-sm font-medium text-slate-800">{p.title || "Untitled phase"}</p>
                <p className="text-xs text-slate-500">
                  {stateText[phaseState(p)]} · {p.due ? `Due ${formatDate(p.due)}` : "No due date"}{isOverdue(p, today) ? " · Overdue" : ""}
                </p>
              </li>
            ))}
          </ol>
        )}
        {tab === "cost" && (
          <div className="space-y-3">
            {phases.filter((p) => !p.changeId).map((p) => (
              <Bar key={p.id} label={p.title || "Untitled phase"} percent={total ? (phaseHours(p) * rate * 100) / total : 0} value={rupees(phaseHours(p) * rate)} />
            ))}
            {approved.map((c) => (
              <Bar key={c.id} label={`Change: ${c.request}`} percent={total ? ((c.hours ?? 0) * (c.rate ?? 0) * 100) / total : 0} value={changeCost(c)} />
            ))}
            <p className="border-t border-slate-200 pt-3 text-sm font-semibold text-slate-800">Total {rupees(total)}</p>
            <p className="text-xs text-slate-500">An estimate for you to review, not a final charge. Clients see only approved change costs.</p>
          </div>
        )}
      </Panel>
    </div>
  );
}
