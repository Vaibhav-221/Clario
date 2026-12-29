"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowRight, Check, CircleAlert, Copy, ExternalLink, LoaderCircle, MessageSquareText, Plus, RefreshCw, ShieldCheck, X } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";

type ClientAnswer = { questionId: string; category: string; prompt: string; answer: string };
type ClientResponse = { id: string; answers: ClientAnswer[]; submittedAt: string | null };

export function ClientClarificationPanel({ projectId, projectName, enabled, busy, onUseAnswers }: {
  projectId: string;
  projectName: string;
  enabled: boolean;
  busy: boolean;
  onUseAnswers: (answers: ClientAnswer[]) => void;
}) {
  const { user } = useAuth();
  const [responses, setResponses] = useState<ClientResponse[]>([]);
  const [url, setUrl] = useState("");
  const [linkActive, setLinkActive] = useState(false);
  const [loadingResponses, setLoadingResponses] = useState(true);
  const [creating, setCreating] = useState(false);
  const [responseReload, setResponseReload] = useState(0);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [selectedResponse, setSelectedResponse] = useState<ClientResponse | null>(null);

  useEffect(() => {
    let active = true;
    if (!user || !projectId) return;
    void user.getIdToken()
      .then((idToken) => fetch(`/api/projects/${encodeURIComponent(projectId)}/client-responses`, {
        headers: { Authorization: `Bearer ${idToken}` },
        cache: "no-store",
      }))
      .then(async (response) => {
        const result: unknown = await response.json();
        if (!response.ok) throw new Error("Could not load client answers.");
        if (active && result && typeof result === "object" && "responses" in result && Array.isArray(result.responses)) {
          setResponses(result.responses as ClientResponse[]);
        }
      })
      .catch(() => { if (active) setError("Could not load client answers."); })
      .finally(() => { if (active) setLoadingResponses(false); });
    return () => { active = false; };
  }, [projectId, responseReload, user]);

  useEffect(() => {
    let active = true;
    if (!user || !projectId) return;
    void user.getIdToken()
      .then((idToken) => fetch(`/api/projects/${encodeURIComponent(projectId)}/client-link`, {
        headers: { Authorization: `Bearer ${idToken}` },
        cache: "no-store",
      }))
      .then(async (response) => {
        const result = (await response.json()) as { active?: boolean };
        if (active && response.ok) setLinkActive(Boolean(result.active));
      })
      .catch(() => { if (active) setError("Could not check for an active client link."); });
    return () => { active = false; };
  }, [projectId, user]);

  const createLink = async () => {
    if (!user) return;
    setCreating(true);
    setError("");
    setCopied(false);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}/client-link`, {
        method: "POST",
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message = result && typeof result === "object" && "error" in result && typeof result.error === "string"
          ? result.error
          : "Could not create the client form link.";
        throw new Error(message);
      }
      if (!result || typeof result !== "object" || !("url" in result) || typeof result.url !== "string") {
        throw new Error("Clario returned an invalid client link.");
      }
      setUrl(result.url);
      setLinkActive(true);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not create the client form link.");
    } finally {
      setCreating(false);
    }
  };

  const revokeLink = async () => {
    if (!user) return;
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}/client-link`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!response.ok) throw new Error("Could not revoke the link.");
      setUrl("");
      setLinkActive(false);
    } catch {
      setError("Could not revoke the client form link.");
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Could not copy the link. Select and copy it manually.");
    }
  };

  return (
    <section className="analyzer-scrollbar h-full min-h-0 overflow-y-auto rounded-xl border border-slate-200 border-l-4 border-l-orange-500 bg-neutral-900 p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-white shadow-sm shadow-orange-900/10"><MessageSquareText className="size-[17px]" /></span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Client clarification form</h2>
            <p className="mt-1 text-[11px] leading-4 text-slate-600">{enabled ? "Share the open questions with your client. They can answer without creating an account." : "Analyze this project first to create its client clarification form."}</p>
          </div>
        </div>
        <Button onClick={() => void createLink()} disabled={creating || !enabled} className="h-9 gap-1.5 self-start px-3 text-[11px] sm:self-auto">
          {creating ? <LoaderCircle className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
          {creating ? "Creating…" : url ? "Create new link" : "Create client link"}
        </Button>
      </div>

      {url && <div className="mt-3 rounded-lg border border-orange-200 bg-white p-3">
        <div className="flex items-center gap-2 text-[10px] font-medium text-emerald-700"><ShieldCheck className="size-3.5" />Private link · expires in 30 days</div>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input readOnly aria-label="Client clarification link" value={url} className="h-9 min-w-0 flex-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-[10px] text-slate-600 outline-none" />
          <div className="flex shrink-0 gap-2">
            <Button onClick={() => void copyLink()} variant="outline" className="h-9 gap-1.5 px-2.5 text-[10px]">{copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}{copied ? "Copied" : "Copy"}</Button>
            <Button onClick={() => void revokeLink()} variant="outline" aria-label="Revoke client form link" className="h-9 w-9 px-0 text-slate-500"><X className="size-3.5" /></Button>
          </div>
        </div>
      </div>}

      {!url && linkActive && <div className="mt-3 flex items-center justify-between gap-3 text-[10px] text-slate-500">
        <span>A client link is active. It can’t be shown again; create a new one to copy it.</span>
        <Button onClick={() => void revokeLink()} variant="outline" className="h-8 px-2.5 text-[10px]">Revoke</Button>
      </div>}

      {error && <p role="alert" className="mt-3 flex items-start gap-1.5 text-[10px] leading-4 text-rose-600"><CircleAlert className="mt-0.5 size-3.5 shrink-0" />{error}</p>}

      <div className="mt-4 border-t border-slate-200 pt-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Client answers {responses.length > 0 && `· ${responses.length}`}</h3>
          <button type="button" onClick={() => { setLoadingResponses(true); setResponseReload((current) => current + 1); }} disabled={loadingResponses} className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 transition hover:text-slate-800 disabled:opacity-50"><RefreshCw className={`size-3 ${loadingResponses ? "animate-spin" : ""}`} />Refresh</button>
        </div>
        {loadingResponses ? <p className="mt-2 flex items-center gap-1.5 text-[10px] text-slate-400"><LoaderCircle className="size-3 animate-spin" />Checking for responses…</p> : responses.length ? (
          <div className="mt-2 space-y-2">
            {responses.map((response, index) => <button key={response.id} type="button" onClick={() => setSelectedResponse(response)} className="flex w-full items-center justify-between gap-3 rounded-lg border border-orange-100 bg-white px-3 py-2.5 text-left transition hover:border-orange-300 hover:bg-orange-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">
              <span className="min-w-0">
                <span className="block text-[11px] font-semibold text-slate-800">Client response {responses.length - index}</span>
                <span className="mt-0.5 block text-[10px] text-slate-500">{response.answers.length} answers{response.submittedAt ? ` · ${new Date(response.submittedAt).toLocaleString()}` : ""}</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-orange-50 px-2.5 py-1.5 text-[10px] font-semibold text-orange-700">Review answers<ExternalLink className="size-3" /></span>
            </button>)}
          </div>
        ) : <p className="mt-2 text-[10px] leading-4 text-slate-400">No client answers yet.</p>}
      </div>

      <Dialog.Root open={Boolean(selectedResponse)} onOpenChange={(open) => { if (!open) setSelectedResponse(null); }}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity" />
          <Dialog.Viewport className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden p-3 sm:p-6">
            <Dialog.Popup className="dashboard-theme flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_80px_-24px_rgba(15,23,42,0.45)] outline-none data-[ending-style]:scale-[0.98] data-[starting-style]:scale-[0.98] transition-transform">
              <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-7 sm:py-5">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><MessageSquareText className="size-5" /></span>
                  <div>
                    <Dialog.Title className="text-lg font-semibold tracking-tight text-slate-900">Client answers</Dialog.Title>
                    <Dialog.Description className="mt-1 text-xs leading-5 text-slate-500">{projectName}{selectedResponse?.submittedAt ? ` · Submitted ${new Date(selectedResponse.submittedAt).toLocaleString()}` : ""}</Dialog.Description>
                  </div>
                </div>
                <Dialog.Close aria-label="Close client response" className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X className="size-4" /></Dialog.Close>
              </div>

              <div className="analyzer-scrollbar max-h-[calc(100dvh-11rem)] space-y-3 overflow-y-auto overscroll-contain px-5 py-4 sm:px-7">
                {selectedResponse?.answers.map((answer, index) => <article key={answer.questionId} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2 py-1 text-[9px] font-semibold uppercase tracking-wide ${answer.category === "unclear" ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-800"}`}>{answer.category === "unclear" ? "Needs detail" : "Missing"}</span>
                    <span className="text-[10px] font-medium text-slate-400">Question {index + 1}</span>
                  </div>
                  <h3 className="mt-3 text-xs font-semibold leading-5 text-slate-700">{answer.prompt}</h3>
                  <div className="mt-2 rounded-lg border border-emerald-100 bg-emerald-50/70 p-3">
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-emerald-700">Client answer</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-800">{answer.answer || "No answer provided."}</p>
                  </div>
                </article>)}
              </div>

              <div className="flex shrink-0 flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                <p className="text-[10px] leading-4 text-slate-500">Use these answers to update the agreed project scope.</p>
                <div className="flex gap-2 sm:justify-end">
                  <Dialog.Close render={<Button variant="outline" className="h-9 px-3 text-xs">Close</Button>} />
                  <Button variant="outline" disabled={busy} onClick={() => { if (selectedResponse) { onUseAnswers(selectedResponse.answers); setSelectedResponse(null); } }} className="h-9 px-3 text-xs">Re-analyze with answers</Button>
                  <Link href={`/dashboard/proposals?projectId=${encodeURIComponent(projectId)}`} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-orange-500 px-3 text-xs font-semibold text-slate-950 transition hover:bg-orange-400">
                    Draft proposal<ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </div>
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}
