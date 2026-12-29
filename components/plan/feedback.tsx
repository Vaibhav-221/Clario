"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Change, Comment, Phase } from "@/lib/plan-types";
import { DeveloperChanges } from "./developer-changes";
import { Thread } from "./thread";
import { ApprovalGate, Panel, Stat, Tabs } from "./ui";
import { ProjectPicker, useAutoRefresh, usePlanApi } from "./use-plan";

const tabs = [["action", "Needs you"], ["all", "Everything"]] as const;

export function Feedback() {
  return (
    <ProjectPicker eyebrow="Client collaboration" title="Client Feedback" description="Answer comments and handle scope changes in one place.">
      {(id) => <Inbox projectId={id} />}
    </ProjectPicker>
  );
}

function Inbox({ projectId }: { projectId: string }) {
  const { user, call } = usePlanApi(projectId);
  const [data, setData] = useState<{ phases: Phase[]; comments: Comment[]; changes: Change[]; saved: boolean } | null>(null);
  const [error, setError] = useState("");
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [tab, setTab] = useState<(typeof tabs)[number][0]>("action");

  const load = () => {
    if (!user) return;
    setApprovalRequired(false);
    void call("GET")
      .then((result) => { setData(result); setError(""); })
      .catch((e: Error & { status?: number }) => {
        if (e.status === 409) { setApprovalRequired(true); setData(null); return; }
        setError(e.message);
      });
  };
  // Load once per project and signed-in user.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { const timer = window.setTimeout(load, 0); return () => window.clearTimeout(timer); }, [projectId, user]);
  useAutoRefresh(load);

  if (approvalRequired) return <ApprovalGate projectId={projectId} feedback />;
  if (!data && error) return <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><p role="alert">{error}</p><Button variant="outline" className="mt-3" onClick={load}>Try again</Button></div>;
  if (!data) return <div aria-label="Loading client feedback" aria-busy="true" className="animate-pulse grid gap-4 xl:grid-cols-2"><div className="h-32 rounded-xl bg-slate-100"/><div className="rounded-xl border border-slate-200 bg-white p-5"><div className="h-5 w-36 rounded bg-slate-100"/><div className="mt-4 space-y-3">{[0,1,2].map((item)=><div key={item} className="h-16 rounded-lg bg-slate-100"/>)}</div></div>{error && <p role="alert" className="text-sm text-red-600">{error}</p>}</div>;
  if (!data.saved) return <p className="text-sm text-slate-500">Save the project plan first.</p>;

  const commentsFor = (phaseId: string) => data.comments.filter((c) => c.phaseId === phaseId);
  const unanswered = data.phases.filter((p) => commentsFor(p.id).at(-1)?.from === "client");
  const pending = data.changes.filter((c) => c.status === "requested");
  const waiting = data.changes.filter((c) => c.status === "quoted" || c.status === "needs_changes");
  const changes = tab === "action" ? pending : [...data.changes].reverse();
  const phases = tab === "action" ? unanswered : data.phases;

  return (
    <div className="space-y-4 text-slate-800">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="To estimate" value={pending.length} />
        <Stat label="Unanswered comments" value={unanswered.length} />
        <Stat label="Waiting on client" value={waiting.length} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs items={tabs} active={tab} onChange={setTab} />
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">Updates every 20 seconds</span>
          <Button variant="outline" onClick={load}>Refresh now</Button>
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Panel title="Scope change requests" detail="Estimate, send back or decline.">
          <DeveloperChanges
            changes={changes}
            onSend={async (body) => {
              const result = await call("POST", body);
              setData((current) => current && { ...current, changes: result.changes });
            }}
          />
        </Panel>
        <Panel title="Conversations" detail="Comments grouped by phase.">
          <div className="space-y-3">
            {!phases.length && <p className="text-sm text-slate-500">You are all caught up.</p>}
            {phases.map((phase) => (
              <article key={phase.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <h3 className="text-sm font-semibold">{phase.title}</h3>
                <Thread
                  comments={commentsFor(phase.id)}
                  onSend={async (text) => {
                    const result = await call("POST", { action: "comment", phaseId: phase.id, text });
                    setData((current) => current && { ...current, comments: result.comments });
                  }}
                />
              </article>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
