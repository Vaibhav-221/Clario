"use client";

import { useState } from "react";
import { formatDate, isComplete, isOverdue, phaseState, progressOf, type Phase } from "@/lib/plan-types";
import { Bar, Panel, Stat, Tabs } from "./ui";

const tabs = [["overview", "Overview"], ["timeline", "Timeline"]] as const;
const stateText = { done: "Completed", active: "In progress", upcoming: "Not started" };

export function PlanInsights({ phases }: { phases: Phase[] }) {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>("overview");
  const today = new Date().toLocaleDateString("en-CA");
  const tasks = phases.flatMap((phase) => phase.tasks);
  const done = phases.reduce((sum, phase) => sum + (isComplete(phase) ? phase.tasks.length : phase.tasks.filter((task) => task.status === "done").length), 0);
  const remaining = tasks.length - done;
  const overdue = phases.filter((phase) => isOverdue(phase, today)).length;
  const nextPhase = phases.find((phase) => !isComplete(phase));
  const nextTasks = nextPhase?.tasks.filter((task) => task.status !== "done").slice(0, 5) ?? [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Progress" value={`${progressOf(phases)}%`} hint={`${done} of ${tasks.length} tasks complete`} />
        <Stat label="Phases" value={phases.length} hint={`${phases.filter(isComplete).length} complete`} />
        <Stat label="Tasks remaining" value={remaining} hint={`${tasks.length} total tasks`} />
        <Stat label="Overdue phases" value={overdue} hint={`${phases.length} phases in total`} />
      </div>
      <Panel title="Project insights" action={<Tabs items={tabs} active={tab} onChange={setTab} />}>
        {tab === "overview" && <div className="space-y-4">
          {phases.map((phase) => <Bar key={phase.id} label={phase.title || "Untitled phase"} percent={progressOf([phase])} value={isComplete(phase) ? "Complete" : `${progressOf([phase])}%`} />)}
          <div>
            <h3 className="text-xs font-semibold text-slate-800">Next up</h3>
            {nextTasks.length ? <ul className="mt-2 space-y-1 text-sm text-slate-600">{nextTasks.map((task) => <li key={task.id}>{task.title || "Untitled task"}</li>)}</ul> : <p className="mt-2 text-xs text-slate-500">Nothing is waiting to start.</p>}
          </div>
        </div>}
        {tab === "timeline" && <ol className="space-y-4 border-l border-slate-200 pl-4">{phases.map((phase) => <li key={phase.id}>
          <p className="text-sm font-medium text-slate-800">{phase.title || "Untitled phase"}</p>
          <p className="text-xs text-slate-500">{stateText[phaseState(phase)]} · {phase.due ? `Due ${formatDate(phase.due)}` : "No due date"}{isOverdue(phase, today) ? " · Overdue" : ""}</p>
        </li>)}</ol>}
      </Panel>
    </div>
  );
}
