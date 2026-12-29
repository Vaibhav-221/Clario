"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Change, Comment, Phase } from "@/lib/plan-types";
import { DeveloperChanges } from "./developer-changes";
import { Thread } from "./thread";
import { ProjectPicker, usePlanApi } from "./use-plan";

export function Feedback() {
  return <ProjectPicker title="Client feedback">{(id) => <Threads projectId={id} />}</ProjectPicker>;
}

function Threads({ projectId }: { projectId: string }) {
  const { user, call } = usePlanApi(projectId);
  const [data, setData] = useState<{ phases: Phase[]; comments: Comment[]; changes: Change[]; saved: boolean } | null>(null);
  const [error, setError] = useState("");

  const load = () => {
    if (!user) return;
    void call("GET").then(setData).catch((e: Error) => setError(e.message));
  };
  // Load once per project and signed-in user.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [projectId, user]);

  if (!data) return <p className="text-sm text-slate-500">{error || "Loading…"}</p>;
  if (!data.saved) return <p className="text-sm text-slate-500">Save the project plan first.</p>;

  return (
    <div className="space-y-4 text-slate-800">
      <Button variant="outline" onClick={load}>Refresh</Button>
      <DeveloperChanges
        changes={data.changes}
        onSend={async (body) => {
          const result = await call("POST", body);
          setData((current) => current && { ...current, changes: result.changes });
        }}
      />
      {data.phases.map((phase) => (
        <section key={phase.id} className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold">{phase.title}</h2>
          <Thread
            comments={data.comments.filter((c) => c.phaseId === phase.id)}
            onSend={async (text) => {
              const result = await call("POST", { action: "comment", phaseId: phase.id, text });
              setData((current) => current && { ...current, comments: result.comments });
            }}
          />
        </section>
      ))}
    </div>
  );
}
