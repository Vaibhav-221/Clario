"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { Check, CheckCircle2, CircleAlert, ClipboardList, Clock3, Copy, Download, FileText, LoaderCircle, Plus, RefreshCw, Send, Sparkles, WandSparkles } from "lucide-react";
import type { Project } from "./types";
import type { ClientClarificationResponse, ProposalDraft, SavedProposal } from "@/lib/proposals/types";
import { downloadApprovedProposalPdf } from "@/lib/proposals/download-approved-pdf";

interface WorkspaceData {
  sourceText: string;
  analysisSummary: string;
  confirmed: string[];
  openQuestions: string[];
  responses: ClientClarificationResponse[];
  proposals: SavedProposal[];
}

const blankProposal: ProposalDraft = { title: "", summary: "", scope: "", deliverables: [], timeline: "", estimatedCost: "", assumptions: "" };

function statusLabel(status: SavedProposal["status"]) {
  if (status === "approved") return "Approved";
  if (status === "changes_requested") return "Changes requested";
  if (status === "shared") return "Awaiting client";
  return "Draft";
}

function proposalStatusDetails(status: SavedProposal["status"] | null) {
  if (status === "approved") return { title: "Approved by client", detail: "The client accepted this proposal.", icon: CheckCircle2, style: "border-emerald-200 bg-emerald-50 text-emerald-800" };
  if (status === "changes_requested") return { title: "Changes requested", detail: "Client feedback is ready. Revise this version and share the next one for review.", icon: CircleAlert, style: "border-orange-200 bg-orange-50 text-orange-800" };
  if (status === "shared") return { title: "Awaiting client review", detail: "This proposal is with the client. Their decision will appear here automatically.", icon: Clock3, style: "border-orange-300 bg-orange-100 text-orange-900" };
  if (status === "draft") return { title: "Draft in progress", detail: "Review the proposal, then share it when it is ready for the client.", icon: FileText, style: "border-slate-200 bg-slate-50 text-slate-700" };
  return { title: "No proposal yet", detail: "Draft a proposal from the project brief and clarification answers.", icon: FileText, style: "border-slate-200 bg-slate-50 text-slate-700" };
}

function proposalPayload(proposal: ProposalDraft) {
  return { ...proposal, deliverables: proposal.deliverables.map((item) => item.trim()).filter(Boolean) };
}

export function ProposalWorkspace({ projects, onCreateProject }: { projects: Project[]; onCreateProject: () => void }) {
  const { user } = useAuth();
  const [selectedProjectId, setSelectedProjectId] = useState(() => typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("projectId") ?? "");
  const [loadedProjectId, setLoadedProjectId] = useState("");
  const [brief, setBrief] = useState("");
  const [analysisSummary, setAnalysisSummary] = useState("");
  const [confirmed, setConfirmed] = useState<string[]>([]);
  const [openQuestions, setOpenQuestions] = useState<string[]>([]);
  const [responses, setResponses] = useState<ClientClarificationResponse[]>([]);
  const [includeClientAnswers, setIncludeClientAnswers] = useState(false);
  const [proposals, setProposals] = useState<SavedProposal[]>([]);
  const [activeProposalId, setActiveProposalId] = useState("");
  const [draft, setDraft] = useState<ProposalDraft>(blankProposal);
  const [draftId, setDraftId] = useState("");
  const [isDirty, setIsDirty] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const loadedProjectRef = useRef("");
  const projectId = projects.some((project) => project.id === selectedProjectId) ? selectedProjectId : projects[0]?.id ?? "";
  const loadingProject = Boolean(projectId && loadedProjectId !== projectId);
  const activeProposal = proposals.find((item) => item.id === activeProposalId) ?? proposals[0] ?? null;
  const currentDraft = draftId ? proposals.find((item) => item.id === draftId) ?? null : null;
  const canEdit = !currentDraft || currentDraft.status === "draft";
  const canShare = Boolean(draft.title.trim() && draft.summary.trim() && draft.scope.trim() && draft.deliverables.some((item) => item.trim()) && draft.timeline.trim() && draft.estimatedCost.trim());
  const previousFeedbackProposal = proposals.find((item) => item.status === "changes_requested");

  const loadWorkspace = useCallback(async () => {
    if (!user || !projectId) return;
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}/proposals`, { headers: { Authorization: `Bearer ${idToken}` }, cache: "no-store" });
      const result: unknown = await response.json();
      if (!response.ok) throw new Error("Could not load this proposal workspace.");
      if (!result || typeof result !== "object" || !("proposals" in result) || !Array.isArray(result.proposals)) throw new Error("Proposal data was invalid.");
      const data = result as WorkspaceData;
      const firstLoad = loadedProjectRef.current !== projectId;
      setError("");
      setProposals(data.proposals);
      setResponses(data.responses ?? []);
      setAnalysisSummary(data.analysisSummary ?? "");
      setConfirmed(data.confirmed ?? []);
      setOpenQuestions(data.openQuestions ?? []);
      if (firstLoad) {
        setBrief(data.sourceText ?? "");
        const first = data.proposals[0];
        if (first) {
          setActiveProposalId(first.id);
          setDraft({ title: first.title, summary: first.summary, scope: first.scope, deliverables: first.deliverables, timeline: first.timeline, estimatedCost: first.estimatedCost, assumptions: first.assumptions });
          setDraftId(first.id);
        }
        loadedProjectRef.current = projectId;
        setLoadedProjectId(projectId);
      }
    } catch (requestError) {
      loadedProjectRef.current = projectId;
      setLoadedProjectId(projectId);
      setError(requestError instanceof Error ? requestError.message : "Could not load this proposal workspace.");
    }
  }, [projectId, user]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadWorkspace(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadWorkspace]);

  useEffect(() => {
    if (activeProposal?.status !== "shared") return;
    const interval = window.setInterval(() => { void loadWorkspace(); }, 8_000);
    return () => window.clearInterval(interval);
  }, [activeProposal?.status, loadWorkspace]);

  const updateDraft = (field: keyof ProposalDraft, value: string | string[]) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setIsDirty(true);
  };

  const generate = async (revisionProposalId?: string) => {
    if (!user || !projectId || !brief.trim()) {
      setError("Select a project and add the full project brief first.");
      return;
    }
    setGenerating(true);
    setError("");
    setNotice("");
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}/proposals`, {
        method: "POST",
        headers: { Authorization: `Bearer ${idToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ brief, includeClientAnswers, revisionProposalId }),
        signal: AbortSignal.timeout(80_000),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message = result && typeof result === "object" && "error" in result && typeof result.error === "string" ? result.error : "Could not draft the proposal.";
        throw new Error(message);
      }
      if (!result || typeof result !== "object" || !("proposal" in result)) throw new Error("Proposal data was invalid.");
      const generated = result as { proposal: SavedProposal; source?: string };
      const saved = generated.proposal;
      setDraft({ title: saved.title, summary: saved.summary, scope: saved.scope, deliverables: saved.deliverables, timeline: saved.timeline, estimatedCost: saved.estimatedCost, assumptions: saved.assumptions });
      setDraftId(saved.id);
      setActiveProposalId(saved.id);
      setProposals((current) => [saved, ...current]);
      setIsDirty(false);
      setShareUrl("");
      setNotice(generated.source === "starter"
        ? "Gemini is temporarily unavailable. A starter draft based on your project details was saved; review it before sharing."
        : "Proposal draft is ready. Review every section before sharing it.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not draft the proposal.");
    } finally {
      setGenerating(false);
    }
  };

  const saveDraft = async () => {
    if (!user || !projectId || !draftId) return false;
    setSaving(true);
    setError("");
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}/proposals/${encodeURIComponent(draftId)}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${idToken}`, "Content-Type": "application/json" },
        body: JSON.stringify(proposalPayload(draft)),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message = result && typeof result === "object" && "error" in result && typeof result.error === "string" ? result.error : "Could not save this draft.";
        throw new Error(message);
      }
      setProposals((current) => current.map((item) => item.id === draftId ? { ...item, ...draft } : item));
      setIsDirty(false);
      return true;
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save this draft.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const share = async () => {
    if (!user || !projectId || !draftId) return;
    if (isDirty && !(await saveDraft())) return;
    setSharing(true);
    setError("");
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}/proposals/${encodeURIComponent(draftId)}/share`, {
        method: "POST",
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message = result && typeof result === "object" && "error" in result && typeof result.error === "string" ? result.error : "Could not share this proposal.";
        throw new Error(message);
      }
      if (!result || typeof result !== "object" || !("url" in result) || typeof result.url !== "string") throw new Error("Proposal link was invalid.");
      setShareUrl(result.url);
      setProposals((current) => current.map((item) => item.id === draftId ? { ...item, status: "shared" } : item));
      setNotice("Proposal link is ready. Share it with the client to request approval.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not share this proposal.");
    } finally {
      setSharing(false);
    }
  };

  const makeEditableCopy = async () => {
    if (!user || !projectId || !activeProposal) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}/proposals/${encodeURIComponent(activeProposal.id)}`, { method: "POST", headers: { Authorization: `Bearer ${idToken}` } });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not create an editable copy.");
      const copy = result.proposal as SavedProposal;
      setProposals((current) => [copy, ...current]); setDraftId(copy.id); setActiveProposalId(copy.id);
      setDraft({ title: copy.title, summary: copy.summary, scope: copy.scope, deliverables: copy.deliverables, timeline: copy.timeline, estimatedCost: copy.estimatedCost, assumptions: copy.assumptions });
      setIsDirty(false); setShareUrl(""); setNotice("Editable copy created. Make your changes, save the draft, then share this new version.");
    } catch (requestError) { setError(requestError instanceof Error ? requestError.message : "Could not create an editable copy."); }
    finally { setSaving(false); }
  };

  const copyShareUrl = async () => {
    try { await navigator.clipboard.writeText(shareUrl); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }
    catch { setError("Could not copy the link. Select it and copy it manually."); }
  };

  const importedAnswerCount = useMemo(() => responses.reduce((count, response) => count + response.answers.length, 0), [responses]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-orange-500">CLIENT ALIGNMENT</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Proposals</h1><p className="mt-1 text-sm text-slate-500">Draft, share, and revise a proposal until your client approves it.</p></div>
        <label className="block w-full text-xs font-medium text-slate-600 sm:max-w-sm">Project
          {projects.length ? <select value={projectId} onChange={(event) => { loadedProjectRef.current = ""; setSelectedProjectId(event.target.value); setLoadedProjectId(""); setBrief(""); setProposals([]); setActiveProposalId(""); setDraft(blankProposal); setDraftId(""); setShareUrl(""); setIncludeClientAnswers(false); setIsDirty(false); setError(""); }} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100">{projects.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.client}</option>)}</select> : <span className="mt-1.5 flex h-10 items-center justify-between rounded-lg border border-slate-200 bg-white px-3 text-slate-500">Create a project to begin<Button onClick={onCreateProject} className="h-7 gap-1 px-2 text-[10px]"><Plus className="size-3" />New</Button></span>}
        </label>
      </div>

      {!projects.length ? null : <>
        <section className="grid gap-4 xl:grid-cols-[minmax(300px,0.85fr)_minmax(0,1.15fr)]">
          <article className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3"><div><h2 className="text-sm font-semibold text-slate-900">Project brief</h2><p className="mt-1 text-[11px] text-slate-500">Edit or paste the full request for this proposal.</p></div><FileText className="size-4 text-orange-500" /></div>
            <textarea value={brief} onChange={(event) => setBrief(event.target.value)} maxLength={12_000} rows={9} disabled={loadingProject} placeholder="Paste the project brief…" className="mt-4 min-h-48 w-full resize-y rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-700 outline-none focus:border-orange-300 focus:bg-white focus:ring-2 focus:ring-orange-100 disabled:opacity-60" />
            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-2"><ClipboardList className="size-4 text-orange-500" /><div><p className="text-[11px] font-semibold text-slate-800">Client clarification form</p><p className="mt-0.5 text-[10px] text-slate-500">{responses.length} submissions · {importedAnswerCount} answers · {openQuestions.length} open · {confirmed.length} confirmed</p></div></div><Button onClick={() => setIncludeClientAnswers((current) => !current)} disabled={loadingProject || (!responses.length && !openQuestions.length)} variant={includeClientAnswers ? "default" : "outline"} className="h-8 gap-1.5 self-start px-2.5 text-[10px] sm:self-auto">{includeClientAnswers ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}{includeClientAnswers ? "Imported" : "Import clarification"}</Button></div>
              {includeClientAnswers && <div className="mt-3 max-h-32 space-y-2 overflow-y-auto border-t border-slate-200 pt-2">{openQuestions.map((question, index) => <p key={`open-${index}`} className="text-[10px] leading-4 text-slate-500">Open question: {question}</p>)}{responses.flatMap((response) => response.answers).map((answer) => <div key={answer.questionId}><p className="text-[10px] leading-4 text-slate-500">{answer.prompt}</p><p className="mt-0.5 text-[10px] leading-4 text-slate-700"><span className="font-semibold">Client answer:</span> {answer.answer}</p></div>)}</div>}
            </div>
            {analysisSummary && <p className="mt-3 line-clamp-2 text-[10px] leading-4 text-slate-500"><span className="font-semibold text-slate-600">Analyzer summary:</span> {analysisSummary}</p>}
          </article>

          <article className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-orange-50 text-orange-600"><WandSparkles className="size-[17px]" /></span><div><h2 className="text-sm font-semibold text-slate-900">Proposal draft</h2><p className="mt-0.5 text-[11px] text-slate-500">Scope, deliverables, timeline, cost, and assumptions.</p></div></div>
              {previousFeedbackProposal && <Button onClick={() => void generate(previousFeedbackProposal.id)} disabled={generating || loadingProject || !brief.trim()} className="h-9 gap-2 px-3 text-[11px]">{generating ? <LoaderCircle className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}Revise with feedback</Button>}
              {activeProposal && activeProposal.status !== "draft" && <Button onClick={() => void makeEditableCopy()} disabled={saving || generating || loadingProject} variant="outline" className="h-9 gap-2 px-3 text-[11px]"><FileText className="size-3.5" />Edit a copy</Button>}
            </div>

            {(() => { const status = proposalStatusDetails(activeProposal?.status ?? null); const StatusIcon = status.icon; return <div className={`mt-4 flex items-start gap-3 rounded-xl border px-3.5 py-3 ${status.style}`} role="status"><StatusIcon className="mt-0.5 size-4 shrink-0" /><div className="min-w-0"><p className="text-xs font-semibold">{status.title}{activeProposal ? ` · v${activeProposal.version}` : ""}</p><p className="mt-1 text-[10px] leading-4 opacity-80">{status.detail}</p></div></div>; })()}

            {loadingProject ? <div className="flex min-h-64 items-center justify-center gap-2 text-xs text-slate-500"><LoaderCircle className="size-4 animate-spin" />Loading project context…</div> : <>
              {currentDraft?.feedback && <div className="mt-4 rounded-lg border border-orange-200 bg-orange-50 p-3"><p className="text-[10px] font-semibold uppercase tracking-wider text-orange-700">Client feedback to address</p><p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-700">{currentDraft.feedback}</p></div>}
              <label className="mt-4 block text-[10px] font-medium text-slate-500">Proposal title<input value={draft.title} onChange={(event) => updateDraft("title", event.target.value)} disabled={!canEdit} maxLength={120} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-orange-300 focus:ring-2 focus:ring-orange-100 disabled:opacity-60" placeholder="Proposal title" /></label>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-[10px] font-medium text-slate-500">Summary<textarea value={draft.summary} onChange={(event) => updateDraft("summary", event.target.value)} disabled={!canEdit} rows={4} maxLength={2000} className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-700 outline-none focus:border-orange-300 focus:ring-2 focus:ring-orange-100 disabled:opacity-60" /></label>
                <label className="text-[10px] font-medium text-slate-500">Scope of work<textarea value={draft.scope} onChange={(event) => updateDraft("scope", event.target.value)} disabled={!canEdit} rows={4} maxLength={8000} className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-700 outline-none focus:border-orange-300 focus:ring-2 focus:ring-orange-100 disabled:opacity-60" /></label>
              </div>
              <label className="mt-3 block text-[10px] font-medium text-slate-500">Deliverables <span className="font-normal">(one per line)</span><textarea value={draft.deliverables.join("\n")} onChange={(event) => updateDraft("deliverables", event.target.value.split("\n"))} disabled={!canEdit} rows={4} className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-700 outline-none focus:border-orange-300 focus:ring-2 focus:ring-orange-100 disabled:opacity-60" /></label>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <label className="text-[10px] font-medium text-slate-500">Estimated timeline<input value={draft.timeline} onChange={(event) => updateDraft("timeline", event.target.value)} disabled={!canEdit} maxLength={1000} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-orange-300 focus:ring-2 focus:ring-orange-100 disabled:opacity-60" /></label>
                <label className="text-[10px] font-medium text-slate-500">Estimated cost<input value={draft.estimatedCost} onChange={(event) => updateDraft("estimatedCost", event.target.value)} disabled={!canEdit} maxLength={1000} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-orange-300 focus:ring-2 focus:ring-orange-100 disabled:opacity-60" /></label>
                <label className="text-[10px] font-medium text-slate-500">Assumptions<input value={draft.assumptions} onChange={(event) => updateDraft("assumptions", event.target.value)} disabled={!canEdit} maxLength={3000} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-orange-300 focus:ring-2 focus:ring-orange-100 disabled:opacity-60" /></label>
              </div>
              {error && <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"><CircleAlert className="size-4 shrink-0" />{error}</p>}
              {notice && <p role="status" className="mt-3 text-xs text-emerald-700">{notice}</p>}
              <p className="mt-3 text-[10px] text-slate-500">Draft versions are editable. Saving keeps your manual changes; sharing sends the saved version for client approval.</p>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <Button onClick={() => void generate()} disabled={generating || loadingProject || !brief.trim()} className="h-9 gap-2 px-3 text-[11px]">{generating ? <LoaderCircle className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}{generating ? "Drafting proposal…" : draftId ? "Regenerate draft" : "Draft proposal"}</Button>
                {draftId && canEdit && <Button onClick={() => void saveDraft()} disabled={saving || !isDirty} variant="outline" className="h-9 gap-2 px-3 text-[11px]">{saving ? <LoaderCircle className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}Save draft</Button>}
                {draftId && (currentDraft?.status === "draft" || currentDraft?.status === "shared") && <Button onClick={() => void share()} disabled={sharing || saving || !canShare} variant="outline" className="h-9 gap-2 px-3 text-[11px]">{sharing ? <LoaderCircle className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}{currentDraft.status === "shared" ? "Create fresh share link" : "Share for approval"}</Button>}
                {activeProposal?.status === "approved" && <Button onClick={() => downloadApprovedProposalPdf({ projectName: projects.find((item) => item.id === projectId)?.name ?? "Project", clientName: projects.find((item) => item.id === projectId)?.client ?? "Client", proposal: activeProposal })} className="h-9 gap-2 px-3 text-[11px]"><Download className="size-3.5" />Download approved PDF</Button>}
                {activeProposal && <span className="inline-flex h-9 items-center rounded-lg bg-slate-100 px-3 text-[10px] font-medium text-slate-600">Version {activeProposal.version} · {statusLabel(activeProposal.status)}</span>}
              </div>
              {shareUrl && <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3"><p className="text-[10px] font-semibold text-emerald-800">Shareable client review link · expires in 30 days</p><div className="mt-2 flex flex-col gap-2 sm:flex-row"><input readOnly value={shareUrl} aria-label="Proposal review link" className="h-9 min-w-0 flex-1 rounded-md border border-emerald-200 bg-white px-2.5 text-[10px] text-slate-700" /><Button onClick={() => void copyShareUrl()} variant="outline" className="h-9 gap-1.5 px-3 text-[10px]">{copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}{copied ? "Copied" : "Copy link"}</Button></div></div>}
            </>}
          </article>
        </section>

        {proposals.length > 0 && <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"><div className="flex items-center justify-between gap-3"><div><h2 className="text-sm font-semibold text-slate-900">Proposal history</h2><p className="mt-1 text-[11px] text-slate-500">Each revision is kept as a separate version.</p></div><button type="button" onClick={() => void loadWorkspace()} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-[10px] font-medium text-slate-600 hover:bg-slate-50"><RefreshCw className="size-3.5" />Refresh status</button></div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{proposals.map((item) => <button key={item.id} type="button" onClick={() => { setActiveProposalId(item.id); setShareUrl(""); setDraft({ title: item.title, summary: item.summary, scope: item.scope, deliverables: item.deliverables, timeline: item.timeline, estimatedCost: item.estimatedCost, assumptions: item.assumptions }); setDraftId(item.id); setIsDirty(false); }} className={`rounded-lg border p-3 text-left transition ${activeProposal?.id === item.id ? "border-orange-300 bg-orange-50/60" : "border-slate-200 bg-slate-50 hover:border-slate-300"}`}><span className="flex items-center justify-between gap-2"><span className="truncate text-xs font-semibold text-slate-800">v{item.version} · {item.title}</span><span className="shrink-0 rounded-full bg-white px-2 py-1 text-[9px] font-medium text-slate-500">{statusLabel(item.status)}</span></span>{item.feedback && <span className="mt-2 line-clamp-2 block text-[10px] leading-4 text-slate-500">Feedback: {item.feedback}</span>}</button>)}</div>
        </section>}
      </>}
    </div>
  );
}
