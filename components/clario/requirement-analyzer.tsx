"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { CheckCircle2, CircleAlert, CircleHelp, LoaderCircle, Plus, Sparkles } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { getProjectAnalysis, saveProjectAnalysis } from "@/lib/firebase/project-analysis";
import type { RequirementAnalysis } from "@/lib/gemini/types";
import type { Project, ProjectAnalysisStatus } from "./types";
import { ClientClarificationPanel } from "./client-clarification-panel";

export function RequirementAnalyzer({
  projects,
  onCreateProject,
}: {
  projects: Project[];
  onCreateProject: () => void;
}) {
  const { user } = useAuth();
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const projectId = projects.some((project) => project.id === selectedProjectId)
    ? selectedProjectId
    : projects[0]?.id ?? "";
  const [sourceText, setSourceText] = useState("");
  const [analysis, setAnalysis] = useState<RequirementAnalysis | null>(null);
  const [loadedProjectId, setLoadedProjectId] = useState("");
  const [approved, setApproved] = useState(false);
  const [hasUnsavedEdits, setHasUnsavedEdits] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [splitPercent, setSplitPercent] = useState(48);
  const [requestPanePercent, setRequestPanePercent] = useState(60);
  const [activeInsightTab, setActiveInsightTab] = useState<"all" | "confirmed" | "unclear" | "missing">("all");
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const leftColumnRef = useRef<HTMLDivElement>(null);
  const loadingSavedAnalysis = Boolean(projectId && loadedProjectId !== projectId);
  const currentAnalysis = loadedProjectId === projectId ? analysis : null;
  const currentApproved = loadedProjectId === projectId && approved;

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    void getProjectAnalysis(projectId)
      .then((saved) => {
        if (!active) return;
        setLoadedProjectId(projectId);
        setSourceText(saved?.sourceText ?? "");
        setAnalysis(saved?.analysis ?? null);
        setApproved(saved?.status === "approved");
        setHasUnsavedEdits(false);
      })
      .catch(() => {
        if (active) {
          setLoadedProjectId(projectId);
          setAnalysis(null);
          setError("Could not load this project's saved analysis. Check your Firestore rules and try again.");
        }
      });
    return () => { active = false; };
  }, [projectId]);

  const persistAnalysis = async (status: ProjectAnalysisStatus) => {
    if (!user || !projectId || loadedProjectId !== projectId || !analysis) return;
    setSaving(true);
    setError("");
    try {
      await saveProjectAnalysis(user.uid, projectId, sourceText.trim(), analysis, status);
      setApproved(status === "approved");
      setHasUnsavedEdits(false);
    } catch {
      setError("Could not save this analysis. Check your Firestore rules and try again.");
    } finally {
      setSaving(false);
    }
  };

  const useClientAnswers = (answers: { prompt: string; answer: string }[]) => {
    const heading = "Client clarifications:";
    const original = sourceText.split(`\n\n${heading}`)[0].trim();
    const added = answers.map((item) => `Question: ${item.prompt}\nClient answered: ${item.answer}`).join("\n\n");
    if (window.confirm("Re-analyze with these answers? This replaces the current analysis and any edits to it.")) {
      void analyze(`${original}\n\n${heading}\n${added}`);
    }
  };

  const analyze = async (input = sourceText) => {
    const text = input.trim();
    if (!projectId) {
      setError("Create or select a project before analyzing requirements.");
      return;
    }
    if (!text) {
      setError("Paste a client request to analyze.");
      return;
    }
    if (text.length > 12_000) {
      setError("Keep the client request under 12,000 characters.");
      return;
    }
    if (!user) {
      setError("Sign in again before analyzing requirements.");
      return;
    }

    setSelectedProjectId(projectId);
    setSourceText(input);
    setLoading(true);
    setError("");
    setAnalysis(null);
    setApproved(false);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch("/api/analyze-requirements", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ sourceText: text }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof result === "object" && result !== null && "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Clario couldn’t analyze this request. Please try again.";
        throw new Error(message);
      }
      if (
        typeof result !== "object" || result === null || !("analysis" in result) ||
        typeof result.analysis !== "object" || result.analysis === null
      ) {
        throw new Error("Clario received an unexpected response. Please try again.");
      }
      const nextAnalysis = result.analysis as RequirementAnalysis;
      setAnalysis(nextAnalysis);
      setHasUnsavedEdits(true);
      try {
        await saveProjectAnalysis(user.uid, projectId, text, nextAnalysis, "draft");
        setHasUnsavedEdits(false);
      } catch {
        setError("Analysis is ready but was not saved. Use Save draft to try again.");
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Clario couldn’t analyze this request. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const editAnalysis = (update: (current: RequirementAnalysis) => RequirementAnalysis) => {
    setAnalysis((current) => current ? update(current) : current);
    setApproved(false);
    setHasUnsavedEdits(true);
  };
  const updateSummary = (summary: string) => editAnalysis((current) => ({ ...current, summary }));
  const updateConfirmed = (index: number, field: "requirement" | "evidence", value: string) => editAnalysis((current) => ({
    ...current,
    confirmed: current.confirmed.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item),
  }));
  const updateUnclear = (index: number, field: "topic" | "evidence" | "question", value: string) => editAnalysis((current) => ({
    ...current,
    unclear: current.unclear.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item),
  }));
  const updateMissing = (index: number, field: "topic" | "why" | "question", value: string) => editAnalysis((current) => ({
    ...current,
    missing: current.missing.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item),
  }));

  const updateSplitFromPointer = (clientX: number) => {
    const bounds = splitContainerRef.current?.getBoundingClientRect();
    if (!bounds || bounds.width === 0) return;
    const nextPercent = ((clientX - bounds.left) / bounds.width) * 100;
    setSplitPercent(Math.min(66, Math.max(34, nextPercent)));
  };
  const startResize = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    updateSplitFromPointer(event.clientX);
  };
  const moveResize = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      updateSplitFromPointer(event.clientX);
    }
  };
  const stopResize = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };
  const handleResizeKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    setSplitPercent((current) => Math.min(66, Math.max(34, current + (event.key === "ArrowRight" ? 2 : -2))));
  };
  const updateRequestPaneFromPointer = (clientY: number) => {
    const bounds = leftColumnRef.current?.getBoundingClientRect();
    if (!bounds || bounds.height === 0) return;
    const nextPercent = ((clientY - bounds.top) / bounds.height) * 100;
    setRequestPanePercent(Math.min(70, Math.max(35, nextPercent)));
  };
  const startRequestResize = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    updateRequestPaneFromPointer(event.clientY);
  };
  const moveRequestResize = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      updateRequestPaneFromPointer(event.clientY);
    }
  };
  const handleRequestResizeKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    setRequestPanePercent((current) => Math.min(70, Math.max(35, current + (event.key === "ArrowDown" ? 2 : -2))));
  };

  return (
    <div className="flex flex-col gap-4 xl:h-full xl:min-h-0">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Requirement Analyzer</h1>
      </div>

      <div ref={splitContainerRef} className="flex min-h-0 flex-1 flex-col gap-4 xl:flex-row xl:gap-0">
        <div ref={leftColumnRef} style={{ "--left-pane-width": `${splitPercent}%` } as React.CSSProperties} className="flex min-w-0 flex-col gap-4 xl:gap-0 xl:min-h-0 xl:flex-[0_0_var(--left-pane-width)]">
        <section style={{ "--request-pane-height": `${requestPanePercent}%` } as React.CSSProperties} className="analyzer-scrollbar flex min-h-[400px] min-w-0 flex-1 flex-col overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:min-h-0 xl:flex-[0_0_var(--request-pane-height)]">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600"><Sparkles className="size-[17px]" /></span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Client&apos;s original request</h2>
              <p className="mt-0.5 text-xs text-slate-500">Choose a project and paste its brief.</p>
            </div>
          </div>
          {projects.length > 0 ? (
            <label className="mt-5 block text-xs font-medium text-slate-600">Project
              <select value={projectId} disabled={loading || saving} onChange={(event) => { setSelectedProjectId(event.target.value); setError(""); }} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100">
                {projects.map((project) => <option key={project.id} value={project.id}>{project.name} · {project.client}</option>)}
              </select>
            </label>
          ) : (
            <div className="mt-5 rounded-lg border border-indigo-100 bg-indigo-50/50 p-4">
              <p className="text-xs leading-5 text-slate-600">Create a project first so the brief and approved analysis can be saved together.</p>
              <Button onClick={onCreateProject} className="mt-3 h-9 gap-2 px-3 text-xs"><Plus className="size-3.5" />Create project</Button>
            </div>
          )}
          <label htmlFor="client-request" className="sr-only">Paste client requirement</label>
          <textarea
            id="client-request"
            value={sourceText}
            onChange={(event) => {
              setSourceText(event.target.value);
              setError("");
              if (analysis) {
                setAnalysis(null);
                setApproved(false);
                setHasUnsavedEdits(false);
              }
            }}
            placeholder="Paste the client's request here…"
            rows={10}
            maxLength={12_000}
            disabled={!projectId || loadingSavedAnalysis || loading}
            className="analyzer-scrollbar mt-4 min-h-[220px] w-full flex-1 resize-y rounded-lg border border-slate-200 bg-slate-50/60 p-4 text-sm leading-6 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:opacity-60 xl:min-h-0"
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="text-[10px] text-slate-400">{sourceText.length.toLocaleString()} / 12,000 characters</span>
            {error && <span role="alert" className="text-xs text-red-600">{error}</span>}
          </div>
          <Button onClick={() => void analyze()} disabled={loading || loadingSavedAnalysis || !projectId || !user} className="mt-4 h-10 w-full gap-2 sm:w-auto sm:px-5">
            {loading ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {loading ? "Analyzing request…" : "Analyze requirements"}
          </Button>
        </section>
        <div
          role="separator"
          aria-label="Adjust request and clarification panel heights"
          aria-orientation="horizontal"
          aria-valuemin={35}
          aria-valuemax={70}
          aria-valuenow={Math.round(requestPanePercent)}
          aria-valuetext={`Client request panel ${Math.round(requestPanePercent)} percent high`}
          tabIndex={0}
          onPointerDown={startRequestResize}
          onPointerMove={moveRequestResize}
          onPointerUp={stopResize}
          onPointerCancel={stopResize}
          onKeyDown={handleRequestResizeKeys}
          className="group hidden h-3 shrink-0 cursor-row-resize touch-none items-center justify-center outline-none xl:flex"
        >
          <span className="h-1 w-14 rounded-full bg-orange-500/70 transition group-hover:bg-orange-500 group-focus-visible:bg-orange-500" />
        </div>
        <div className="min-h-[170px] min-w-0 flex-1 xl:min-h-0">
          <ClientClarificationPanel
            key={projectId}
            projectId={projectId}
            projectName={projects.find((project) => project.id === projectId)?.name ?? "Project"}
            enabled={Boolean(currentAnalysis)}
            busy={loading || loadingSavedAnalysis}
            onUseAnswers={useClientAnswers}
          />
        </div>
        </div>

        <div
          role="separator"
          aria-label="Resize analyzer panels"
          aria-orientation="vertical"
          aria-valuemin={34}
          aria-valuemax={66}
          aria-valuenow={Math.round(splitPercent)}
          aria-valuetext={`Client workspace panel ${Math.round(splitPercent)} percent wide`}
          tabIndex={0}
          onPointerDown={startResize}
          onPointerMove={moveResize}
          onPointerUp={stopResize}
          onPointerCancel={stopResize}
          onKeyDown={handleResizeKeys}
          className="group hidden w-3 shrink-0 cursor-col-resize touch-none items-center justify-center outline-none xl:flex"
        >
          <span className="h-14 w-1 rounded-full bg-slate-300 transition group-hover:bg-indigo-400 group-focus-visible:bg-indigo-500" />
        </div>

        <section className="flex min-h-[390px] min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:min-h-0 xl:flex-1" aria-live="polite">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-violet-50 text-violet-600"><Sparkles className="size-[17px]" /></span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Requirement insights</h2>
              <p className="mt-0.5 text-xs text-slate-500">{currentAnalysis ? (currentApproved ? "Approved project analysis" : "Review and edit before approval") : "Your structured brief"}</p>
            </div>
          </div>
          <div className="analyzer-scrollbar mt-4 min-h-0 flex-1 overflow-y-auto pr-2">
          {loadingSavedAnalysis ? (
            <div className="flex min-h-[315px] items-center justify-center gap-2 text-xs text-slate-500"><LoaderCircle className="size-4 animate-spin" />Loading saved analysis…</div>
          ) : currentAnalysis ? (
            <div className="space-y-5">
              <div role="tablist" aria-label="Filter requirement insights" className="grid grid-cols-4 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                {([
                  ["all", "All", currentAnalysis.confirmed.length + currentAnalysis.unclear.length + currentAnalysis.missing.length],
                  ["confirmed", "Confirmed", currentAnalysis.confirmed.length],
                  ["unclear", "Unclear", currentAnalysis.unclear.length],
                  ["missing", "Missing", currentAnalysis.missing.length],
                ] as const).map(([tab, label, count]) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={activeInsightTab === tab}
                    onClick={() => setActiveInsightTab(tab)}
                    className={`flex min-w-0 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-[10px] font-semibold transition sm:text-xs ${activeInsightTab === tab ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200" : "text-slate-500 hover:bg-white/70 hover:text-slate-800"}`}
                  >
                    <span className="truncate">{label}</span>
                    <span className={`rounded-full px-1.5 py-0.5 text-[9px] leading-none ${activeInsightTab === tab ? "bg-indigo-50 text-indigo-700" : "bg-slate-200/70 text-slate-500"}`}>{count}</span>
                  </button>
                ))}
              </div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Project summary
                <textarea value={currentAnalysis.summary} onChange={(event) => updateSummary(event.target.value)} rows={3} className="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm font-normal normal-case leading-5 text-slate-700 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100" />
              </label>
              {(activeInsightTab === "all" || activeInsightTab === "confirmed") && <RequirementSection title="Confirmed" count={currentAnalysis.confirmed.length} tone="green" icon={<CheckCircle2 className="size-4" />}>
                {currentAnalysis.confirmed.map((item, index) => <article key={`confirmed-${index}`} className="rounded-lg border border-emerald-100 bg-emerald-50/40 p-3">
                  <EditableField label="Requirement" value={item.requirement} onChange={(value) => updateConfirmed(index, "requirement", value)} />
                  <EditableField label="Evidence" value={item.evidence} onChange={(value) => updateConfirmed(index, "evidence", value)} />
                </article>)}
              </RequirementSection>}
              {(activeInsightTab === "all" || activeInsightTab === "unclear") && <RequirementSection title="Unclear" count={currentAnalysis.unclear.length} tone="amber" icon={<CircleHelp className="size-4" />}>
                {currentAnalysis.unclear.map((item, index) => <article key={`unclear-${index}`} className="rounded-lg border border-amber-100 bg-amber-50/40 p-3">
                  <EditableField label="Topic" value={item.topic} onChange={(value) => updateUnclear(index, "topic", value)} />
                  <EditableField label="Evidence" value={item.evidence} onChange={(value) => updateUnclear(index, "evidence", value)} />
                  <EditableField label="Question for client" value={item.question} onChange={(value) => updateUnclear(index, "question", value)} />
                </article>)}
              </RequirementSection>}
              {(activeInsightTab === "all" || activeInsightTab === "missing") && <RequirementSection title="Missing" count={currentAnalysis.missing.length} tone="rose" icon={<CircleAlert className="size-4" />}>
                {currentAnalysis.missing.map((item, index) => <article key={`missing-${index}`} className="rounded-lg border border-rose-100 bg-rose-50/40 p-3">
                  <EditableField label="Topic" value={item.topic} onChange={(value) => updateMissing(index, "topic", value)} />
                  <EditableField label="Why it matters" value={item.why} onChange={(value) => updateMissing(index, "why", value)} />
                  <EditableField label="Question for client" value={item.question} onChange={(value) => updateMissing(index, "question", value)} />
                </article>)}
              </RequirementSection>}
              <div className="border-t border-slate-100 pt-4">
                <div className="flex flex-wrap gap-2">
                  {hasUnsavedEdits && <Button onClick={() => void persistAnalysis("draft")} disabled={saving} variant="outline" className="h-9 gap-2 text-xs">{saving && <LoaderCircle className="size-3.5 animate-spin" />}Save draft</Button>}
                  <Button onClick={() => void persistAnalysis("approved")} disabled={saving || (currentApproved && !hasUnsavedEdits)} className="h-9 gap-2 text-xs">
                    {saving ? <LoaderCircle className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-4" />}
                    {saving ? "Saving…" : currentApproved && !hasUnsavedEdits ? "Analysis approved" : "Approve analysis"}
                  </Button>
                </div>
                <p className="mt-2 text-[10px] leading-4 text-slate-400">Drafts and approvals are saved to this project in Firestore.</p>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[315px] flex-col items-center justify-center px-5 text-center">
              <div className="flex size-16 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50/70 text-indigo-500"><Sparkles className="size-7" strokeWidth={1.5} /></div>
              <h3 className="mt-5 text-sm font-medium text-slate-800">{projectId ? "Ready to clarify the brief" : "Start with a project"}</h3>
              <p className="mt-2 max-w-[270px] text-xs leading-5 text-slate-500">{projectId ? "Paste the client's request and run an analysis to see confirmed, unclear, and missing requirements." : "Create a project to begin the requirement analysis workflow."}</p>
            </div>
          )}
          </div>
        </section>
      </div>
    </div>
  );
}

function EditableField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="mt-2 block text-[10px] font-medium text-slate-500">{label}
    <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={2} className="mt-1 w-full resize-y rounded-md border border-white/80 bg-white/80 p-2 text-xs font-normal leading-5 text-slate-700 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100" />
  </label>;
}

function RequirementSection({ title, count, tone, icon, children }: { title: string; count: number; tone: "green" | "amber" | "rose"; icon: React.ReactNode; children: React.ReactNode }) {
  const colors = { green: "text-emerald-700", amber: "text-amber-700", rose: "text-rose-700" };
  return <section>
    <h3 className={`mb-2 flex items-center gap-2 text-xs font-semibold ${colors[tone]}`}>{icon}{title}<span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">{count}</span></h3>
    {count ? <div className="space-y-2">{children}</div> : <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">No items identified.</p>}
  </section>;
}
