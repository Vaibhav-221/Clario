"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Link2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Phase } from "@/lib/plan-types";
import { statusLabels } from "@/lib/plan-types";
import { PhaseEditor } from "./phase-editor";
import { PlanInsights } from "./plan-insights";
import { ApprovalGate, field, Panel } from "./ui";
import { ProjectPicker, usePlanApi } from "./use-plan";

export function Planner() {
  return <ProjectPicker eyebrow="Delivery" title="Project Planner">
    {(id) => <Plan projectId={id} />}
  </ProjectPicker>;
}

function download(phases: Phase[]) {
  const text = phases.map((phase) => [
    `## ${phase.title || "Untitled phase"}${phase.due ? ` (due ${new Date(`${phase.due}T00:00:00Z`).toLocaleDateString()})` : ""}`,
    ...phase.tasks.map((task) => `- [${task.status === "done" ? "x" : " "}] ${task.title} · ${statusLabels[task.status]}`),
  ].join("\n")).join("\n\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  const link = document.createElement("a"); link.href = url; link.download = "project-plan.md"; link.click(); URL.revokeObjectURL(url);
}

function Plan({ projectId }: { projectId: string }) {
  const { user, call } = usePlanApi(projectId);
  const [phases, setPhases] = useState<Phase[] | null>(null);
  const [dirty, setDirty] = useState(false);
  const [revision, setRevision] = useState(0);
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [copied, setCopied] = useState(false);
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [proposalId, setProposalId] = useState("");
  const [proposalVersion, setProposalVersion] = useState(0);
  const [proposalFingerprint, setProposalFingerprint] = useState("");
  const [proposalChanged, setProposalChanged] = useState(false);

  const load = () => {
    if (!user) return;
    setApprovalRequired(false);
    setMessage("");
    void call("GET")
      .then((result) => { setPhases(result.phases); setRevision(result.revision); setDirty(false); setUrl(""); setProposalId(result.proposalId); setProposalVersion(result.proposalVersion); setProposalFingerprint(result.proposalFingerprint); setProposalChanged(Boolean(result.proposalChanged)); })
      .catch((error: Error & { status?: number }) => {
        if (error.status === 409) { setPhases(null); setApprovalRequired(true); return; }
        setMessage(error.message);
      });
  };
  // Load once per project and signed-in user.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { const timer = window.setTimeout(load, 0); return () => window.clearTimeout(timer); }, [projectId, user]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const change = (next: Phase[]) => { setPhases(next); setDirty(true); setMessage(""); };
  const run = async (name: string, action: () => Promise<void>) => {
    setBusy(name); setMessage("");
    try { await action(); } catch (error) {
      const requestError = error as Error & { status?: number };
      if (requestError.status === 409 && requestError.message.toLowerCase().includes("proposal changed")) setProposalChanged(true);
      setMessage(requestError.message);
    }
    finally { setBusy(""); }
  };
  const save = async (next: Phase[]) => {
    const result = await call("PUT", { phases: next, revision, proposalId, proposalVersion, proposalFingerprint });
    setPhases(result.phases); setRevision(result.revision); setDirty(false);
    return result.phases as Phase[];
  };
  const draft = () => {
    if (phases?.length && !window.confirm("Replace the current phase plan with a new breakdown from the approved proposal?")) return;
    void run("draft", async () => {
      const result = await call("POST", { action: "draft" });
      setPhases(result.phases); setProposalId(result.proposalId); setProposalVersion(result.proposalVersion); setProposalFingerprint(result.proposalFingerprint); setProposalChanged(false); setDirty(true); setUrl("");
      setMessage(result.notice || "The approved proposal is now broken into phases. Review and save the plan.");
    });
  };
  const markPhaseComplete = (phaseId: string) => {
    if (!phases) return;
    const next = phases.map((phase) => phase.id === phaseId
      ? { ...phase, completed: true, acknowledged: false, tasks: phase.tasks.map((task) => ({ ...task, status: "done" as const })) }
      : phase);
    setPhases(next); setDirty(true);
    void run("complete", async () => {
      await save(next);
      setMessage("Phase marked complete. The client progress page will show it on its next refresh.");
    });
  };
  const generateLink = () => void run("link", async () => {
    if (dirty && phases) await save(phases);
    setUrl((await call("POST", { action: "link" })).url);
    setMessage("Private client progress link generated.");
  });

  if (approvalRequired) return <ApprovalGate projectId={projectId} />;
  if (!phases && message) return <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><p role="alert">{message}</p><Button variant="outline" className="mt-3" onClick={load}>Try again</Button></div>;
  if (!phases) return <div aria-label="Loading project planner" aria-busy="true" className="animate-pulse grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"><section className="rounded-xl border border-slate-200 bg-white p-5"><div className="h-5 w-40 rounded bg-slate-100"/><div className="mt-5 h-10 rounded bg-slate-100"/><div className="mt-4 space-y-3">{[0,1,2].map((item)=><div key={item} className="h-28 rounded-xl bg-slate-100"/>)}</div></section><section className="rounded-xl border border-slate-200 bg-white p-5"><div className="h-5 w-36 rounded bg-slate-100"/><div className="mt-5 grid grid-cols-2 gap-3">{[0,1,2,3].map((item)=><div key={item} className="h-20 rounded-xl bg-slate-100"/>)}</div></section></div>;

  return <div className="space-y-4">
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <Panel title={`Plan builder · ${phases.length} ${phases.length === 1 ? "phase" : "phases"}`} detail="Build from the client-approved scope, then review the phases and tasks before sharing progress." action={(phases.length === 0 || proposalChanged) ? <Button disabled={Boolean(busy)} onClick={draft} className="h-9 gap-2 bg-orange-500 px-3 text-xs font-semibold text-[#111] hover:bg-orange-400"><Sparkles className="size-3.5"/>{busy === "draft" ? "Syncing phases…" : proposalChanged ? "Sync proposal changes" : "Build phases from proposal"}</Button> : undefined}>
        <div className="space-y-3">
          {!phases.length && <div className="rounded-xl border border-dashed border-orange-200 bg-orange-50/60 p-5"><h3 className="text-sm font-semibold text-slate-900">Start with the approved scope</h3><p className="mt-1 text-xs leading-5 text-slate-600">Clario will organize the approved proposal into a practical sequence of phases and tasks. You can edit every item before saving.</p></div>}
          <fieldset disabled={Boolean(busy)} className="space-y-3">
            {phases.map((phase, index) => <PhaseEditor key={phase.id} phase={phase} index={index} total={phases.length}
              onChange={(next) => change(phases.map((item) => item.id === next.id ? next : item))}
              onRemove={() => { if (window.confirm("Remove this phase and its tasks?")) change(phases.filter((item) => item.id !== phase.id)); }}
              onMove={(step) => { const next = [...phases]; [next[index], next[index + step]] = [next[index + step], next[index]]; change(next); }}
              onMarkComplete={() => markPhaseComplete(phase.id)} completionBusy={busy === "complete"} />)}
          </fieldset>
          {phases.length > 0 && <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={phases.length >= 20 || Boolean(busy)} onClick={() => change([...phases, { id: crypto.randomUUID(), title: "", tasks: [] }])}>Add phase</Button>
            <Button disabled={Boolean(busy) || !dirty} onClick={() => void run("save", async () => { await save(phases); setMessage("Plan saved."); })}>{busy === "save" ? "Saving…" : "Save plan"}</Button>
            <Button variant="outline" disabled={Boolean(busy)} onClick={() => { if (!dirty || window.confirm("Discard unsaved edits and reload?")) load(); }}>Reload</Button>
            <Button variant="outline" onClick={() => download(phases)}>Export plan</Button>
          </div>}
          {dirty && <p className="text-xs text-slate-500">You have unsaved changes.</p>}
          {message && <p role="status" className="text-sm text-slate-600">{message}</p>}
        </div>
      </Panel>
      <div className="space-y-4">
        {phases.length > 0 && <PlanInsights phases={phases} />}
        <Panel title="Client progress link" detail="Share a private view of the approved plan and its progress." action={<Button disabled={Boolean(busy) || !phases.length} onClick={generateLink} className="h-9 gap-2 bg-orange-500 px-3 text-xs font-semibold text-[#111] hover:bg-orange-400">{busy === "link" ? "Generating…" : <><Link2 className="size-3.5"/>Generate link</>}</Button>}>
          {url ? <div className="flex flex-col gap-2 sm:flex-row"><input readOnly aria-label="Client progress link" value={url} onFocus={(event) => event.target.select()} className={field}/><Button variant="outline" onClick={() => void navigator.clipboard.writeText(url).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1600); }).catch(() => setMessage("Copy failed; select the link and copy it."))}>{copied ? <Check className="size-4"/> : <Copy className="size-4"/>}{copied ? "Copied" : "Copy link"}</Button></div> : <p className="flex items-center gap-2 text-xs text-slate-500"><Link2 className="size-4"/>Save your plan to generate a shareable client view.</p>}
        </Panel>
      </div>
    </div>
  </div>;
}
