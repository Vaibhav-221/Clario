"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate, statusLabels, type Change, type Phase } from "@/lib/plan-types";
import { PhaseEditor } from "./phase-editor";
import { PlanInsights } from "./plan-insights";
import { field, Panel } from "./ui";
import { ProjectPicker, usePlanApi } from "./use-plan";

export function Planner() {
  return (
    <ProjectPicker eyebrow="Delivery" title="Project Planner" description="Draft a plan with AI, refine it, and track it to delivery.">
      {(id) => <Plan projectId={id} />}
    </ProjectPicker>
  );
}

function download(phases: Phase[]) {
  const text = phases
    .map((p) => [
      `## ${p.title || "Untitled phase"}${p.due ? ` (due ${formatDate(p.due)})` : ""}`,
      ...p.tasks.map((t) => `- [${t.status === "done" ? "x" : " "}] ${t.title} · ${statusLabels[t.status]}${t.hours ? ` · ${t.hours} h` : ""}`),
    ].join("\n"))
    .join("\n\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "project-plan.md";
  link.click();
  URL.revokeObjectURL(url);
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
  const [busy, setBusy] = useState("");
  const [copied, setCopied] = useState(false);

  const load = () => {
    if (!user) return;
    void call("GET")
      .then((r) => {
        setPhases(r.phases);
        setRevision(r.revision);
        setRate(r.rate);
        setChanges(r.changes);
        setDirty(!r.saved);
        setMessage("");
      })
      .catch((e: Error) => setMessage(e.message));
  };
  // Load once per project and signed-in user.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [projectId, user]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!phases && message) return <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><p role="alert">{message}</p><Button variant="outline" className="mt-3" onClick={load}>Try again</Button></div>;
  if (!phases) return <div aria-label="Loading project planner" aria-busy="true" className="animate-pulse grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"><section className="rounded-xl border border-slate-200 bg-white p-5"><div className="h-5 w-40 rounded bg-slate-100"/><div className="mt-5 h-10 rounded bg-slate-100"/><div className="mt-4 space-y-3">{[0,1,2].map((item)=><div key={item} className="h-28 rounded-xl bg-slate-100"/>)}</div></section><section className="rounded-xl border border-slate-200 bg-white p-5"><div className="h-5 w-36 rounded bg-slate-100"/><div className="mt-5 grid grid-cols-2 gap-3">{[0,1,2,3].map((item)=><div key={item} className="h-20 rounded-xl bg-slate-100"/>)}</div></section>{message && <p role="alert" className="text-sm text-red-600">{message}</p>}</div>;

  const change = (next: Phase[]) => { setPhases(next); setDirty(true); setMessage(""); };
  const move = (index: number, step: -1 | 1) => {
    const next = [...phases];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    change(next);
  };
  const run = async (name: string, action: () => Promise<void>) => {
    setBusy(name);
    setMessage("");
    try { await action(); } catch (e) { setMessage((e as Error).message); } finally { setBusy(""); }
  };

  const markPhaseComplete = (phaseId: string) => {
    const next = phases.map((phase) => phase.id === phaseId ? { ...phase, completed: true, acknowledged: false } : phase);
    setPhases(next);
    setDirty(true);
    void run("complete", async () => {
      const saved = await call("PUT", { phases: next, revision, rate });
      setPhases(saved.phases); setRevision(saved.revision); setDirty(false);
      setMessage("Phase marked complete. The client progress page will show it on its next refresh.");
    });
  };

  const draft = () => {
    const kept = phases.filter((p) => p.changeId || p.tasks.some((t) => t.status !== "pending"));
    if (phases.some((p) => p.tasks.length) && !window.confirm("Replace the phases where no work has started with an AI draft?")) return;
    void run("draft", async () => {
      const result = await call("POST", { action: "draft" });
      setPhases([...kept, ...result.phases].slice(0, 20));
      setDirty(true);
      setMessage("AI draft ready. Review it, then save.");
    });
  };

  const allTasks = phases.flatMap((p) => p.tasks);

  return (
    <>
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <Panel title={`Plan builder · ${phases.length} ${phases.length === 1 ? "phase" : "phases"}`} detail="Gemini suggests, you decide. Nothing is shared until you save." action={<Button disabled={Boolean(busy)} onClick={draft}>{busy === "draft" ? "Drafting…" : "Draft with AI"}</Button>}>
        <div className="space-y-3">
          <label className="block text-xs font-medium text-slate-600">Hourly rate (₹)
            <input type="number" min="0" value={rate || ""} onChange={(e) => { setRate(Number(e.target.value)); setDirty(true); }} className={`${field} mt-1`} />
          </label>
          <fieldset disabled={busy === "draft" || busy === "save"} className="space-y-3">
            {phases.map((phase, index) => (
              <PhaseEditor
                key={phase.id}
                phase={phase}
                index={index}
                total={phases.length}
                allTasks={allTasks}
                rate={rate}
                onChange={(next) => change(phases.map((p) => (p.id === next.id ? next : p)))}
                onRemove={() => { if (window.confirm("Remove this phase and its tasks?")) change(phases.filter((p) => p.id !== phase.id)); }}
                onMove={(step) => move(index, step)}
                onMarkComplete={() => markPhaseComplete(phase.id)}
                completionBusy={busy === "complete"}
              />
            ))}
          </fieldset>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={phases.length >= 20} onClick={() => change([...phases, { id: crypto.randomUUID(), title: "", tasks: [] }])}>Add phase</Button>
            <Button disabled={Boolean(busy) || !dirty} onClick={() => void run("save", async () => {
              const r = await call("PUT", { phases, revision, rate });
              setPhases(r.phases); setRevision(r.revision); setDirty(false); setMessage("Plan saved.");
            })}>{busy === "save" ? "Saving…" : "Save plan"}</Button>
            <Button variant="outline" disabled={Boolean(busy)} onClick={() => { if (!dirty || window.confirm("Discard unsaved edits and reload?")) load(); }}>Reload</Button>
            <Button variant="outline" onClick={() => download(phases)}>Export plan</Button>
          </div>
          {dirty && <p className="text-xs text-slate-500">You have unsaved changes.</p>}
          {message && <p role="status" className="text-sm text-slate-600">{message}</p>}
        </div>
      </Panel>
      <PlanInsights phases={phases} changes={changes} rate={rate} />
    </div>
    <Panel title="Client progress link" detail="Generate a private link for your client to view progress and leave feedback." action={<Button disabled={Boolean(busy) || !phases.length} onClick={() => void run("link", async () => {
      if (dirty) { const saved = await call("PUT", { phases, revision, rate }); setPhases(saved.phases); setRevision(saved.revision); setDirty(false); }
      setUrl((await call("POST", { action: "link" })).url);
      setMessage("Private client progress link generated.");
    })}>{busy === "link" ? "Generating…" : url ? "Generate new link" : "Generate link"}</Button>}>
      {url ? <div className="flex flex-col gap-2 sm:flex-row"><input readOnly aria-label="Client progress link" value={url} onFocus={(e) => e.target.select()} className={field}/><Button variant="outline" onClick={() => void navigator.clipboard.writeText(url).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1600); }).catch(() => setMessage("Copy failed; select the link and copy it."))}>{copied ? <Check className="size-4"/> : <Copy className="size-4"/>}{copied ? "Copied" : "Copy link"}</Button></div> : <p className="flex items-center gap-2 text-xs text-slate-500"><Link2 className="size-4"/>Save your plan and generate a shareable client view.</p>}
    </Panel>
    </>
  );
}
