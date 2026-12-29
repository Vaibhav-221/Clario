"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, Clock3, Download, LoaderCircle, Send, Sparkles } from "lucide-react";
import { downloadApprovedProposalPdf } from "@/lib/proposals/download-approved-pdf";

type SharedProposal = {
  title: string;
  summary: string;
  scope: string;
  deliverables: string[];
  timeline: string;
  estimatedCost: string;
  assumptions: string;
  version: number;
  decidedAt: string | null;
  status: "shared" | "approved" | "changes_requested";
  feedback: string | null;
};
type ProposalResponse = { projectName: string; clientName: string; proposal: SharedProposal };

export function ClientProposalReview({ token }: { token: string }) {
  const [data, setData] = useState<ProposalResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async (): Promise<ProposalResponse> => {
    const response = await fetch(`/api/client/proposals/${encodeURIComponent(token)}`, { cache: "no-store" });
    const result: unknown = await response.json();
    if (!response.ok) throw new Error("This proposal link is invalid, expired, or revoked.");
    if (!result || typeof result !== "object" || !("proposal" in result)) throw new Error("This proposal could not be loaded.");
    return result as ProposalResponse;
  }, [token]);

  useEffect(() => {
    let active = true;
    void refresh().then((nextData) => {
      if (active) setData(nextData);
    }).catch((requestError: unknown) => {
      if (active) setError(requestError instanceof Error ? requestError.message : "This proposal could not be loaded.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refresh]);

  useEffect(() => {
    if (data?.proposal.status !== "shared") return;
    const interval = window.setInterval(() => { void refresh().then(setData).catch(() => {}); }, 8_000);
    return () => window.clearInterval(interval);
  }, [data?.proposal.status, refresh]);

  const decide = async (decision: "approve" | "request_changes") => {
    setSending(true);
    setError("");
    try {
      const response = await fetch(`/api/client/proposals/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, feedback: decision === "request_changes" ? feedback.trim() : undefined }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message = result && typeof result === "object" && "error" in result && typeof result.error === "string"
          ? result.error : "Clario could not save your response.";
        throw new Error(message);
      }
      setData(await refresh());
      setShowFeedback(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Clario could not save your response.");
    } finally {
      setSending(false);
    }
  };

  const proposal = data?.proposal;
  return (
    <main className="min-h-screen bg-[#111] px-4 py-7 text-[#f5f5f0] sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-orange-500 text-[#111]"><Sparkles className="size-5" /></span>
          <div><p className="text-sm font-semibold">clario</p><p className="text-xs text-neutral-400">Project proposal for client review</p></div>
        </header>

        {loading ? <section className="flex min-h-64 items-center justify-center gap-2 rounded-2xl border border-[#333] bg-[#1c1c1c] text-sm text-neutral-400"><LoaderCircle className="size-4 animate-spin" />Loading proposal…</section> : proposal ? (
          <>
            <section className="overflow-hidden rounded-2xl border border-[#333] bg-[#1c1c1c] shadow-2xl shadow-black/20">
              <div className="border-b border-[#333] bg-gradient-to-r from-[#211b16] to-[#1c1c1c] px-5 py-6 sm:px-8 sm:py-8">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-orange-400">Proposal for {data.projectName}</p>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{proposal.title}</h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-neutral-300">{proposal.summary}</p>
                <p className="mt-4 text-xs text-neutral-500">Prepared for {data.clientName}</p>
              </div>

              <div className="space-y-6 px-5 py-6 sm:px-8">
                <section>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-orange-300">Scope of work</h2>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-300">{proposal.scope}</p>
                </section>
                <section>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-orange-300">Deliverables</h2>
                  <ul className="mt-3 space-y-2">
                    {proposal.deliverables.map((item, index) => <li key={`${index}-${item}`} className="flex gap-3 text-sm leading-6 text-neutral-300"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-orange-500" />{item}</li>)}
                  </ul>
                </section>
                <div className="grid gap-3 sm:grid-cols-2">
                  <section className="rounded-xl border border-[#333] bg-[#151515] p-4">
                    <h2 className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-neutral-400"><Clock3 className="size-3.5 text-orange-400" />Estimated timeline</h2>
                    <p className="mt-2 text-sm leading-5 text-neutral-200">{proposal.timeline}</p>
                  </section>
                  <section className="rounded-xl border border-[#333] bg-[#151515] p-4">
                    <h2 className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Estimated cost</h2>
                    <p className="mt-2 text-sm leading-5 text-neutral-200">{proposal.estimatedCost}</p>
                  </section>
                </div>
                {proposal.assumptions && <section className="rounded-xl border border-[#333] bg-[#151515] p-4">
                  <h2 className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Assumptions and notes</h2>
                  <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-neutral-300">{proposal.assumptions}</p>
                </section>}

                {proposal.status === "approved" && <div role="status" className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-200"><CheckCircle2 className="mt-0.5 size-5 shrink-0" /><div><p className="font-semibold">Proposal approved</p><p className="mt-1 text-xs leading-5 text-neutral-400">The developer has been notified. Thank you for confirming the scope.</p></div></div>}
                {proposal.status === "approved" && <button type="button" onClick={() => downloadApprovedProposalPdf({ projectName: data.projectName, clientName: data.clientName, proposal: { ...proposal, id: "shared", projectId: "", createdAt: null, updatedAt: null, publishedAt: null, feedback: null } })} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 text-xs font-semibold text-[#111] hover:bg-orange-400"><Download className="size-4" />Download approved PDF</button>}
                {proposal.status === "changes_requested" && <div role="status" className="flex items-start gap-3 rounded-xl border border-orange-500/20 bg-orange-500/5 p-4 text-sm text-orange-200"><CircleAlert className="mt-0.5 size-5 shrink-0" /><div><p className="font-semibold">Feedback sent to the developer</p><p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-neutral-300">{proposal.feedback}</p></div></div>}
              </div>

              {proposal.status === "shared" && <div className="border-t border-[#333] bg-[#171717] px-5 py-5 sm:px-8">
                <p className="text-xs font-semibold text-neutral-200">Does this proposal match what you need?</p>
                {showFeedback ? <div className="mt-3 space-y-3">
                  <label className="block text-xs text-neutral-400">What should be changed?
                    <textarea value={feedback} onChange={(event) => setFeedback(event.target.value)} minLength={10} maxLength={4_000} rows={4} placeholder="Describe what you’d like adjusted…" className="mt-2 w-full resize-y rounded-xl border border-[#383838] bg-[#111] p-3 text-sm leading-6 text-neutral-100 outline-none placeholder:text-neutral-600 focus:border-orange-500/60 focus:ring-2 focus:ring-orange-500/15" />
                  </label>
                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button type="button" onClick={() => setShowFeedback(false)} className="h-10 rounded-lg border border-[#383838] px-4 text-xs font-medium text-neutral-300 hover:bg-[#222]">Back</button>
                    <button type="button" onClick={() => void decide("request_changes")} disabled={sending || feedback.trim().length < 10} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 text-xs font-semibold text-[#111] hover:bg-orange-400 disabled:opacity-50">{sending ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}Send feedback</button>
                  </div>
                </div> : <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <button type="button" onClick={() => void decide("approve")} disabled={sending} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 text-xs font-semibold text-[#111] hover:bg-orange-400 disabled:opacity-50">{sending ? <LoaderCircle className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}Approve proposal</button>
                  <button type="button" onClick={() => setShowFeedback(true)} disabled={sending} className="h-10 rounded-lg border border-[#444] px-4 text-xs font-semibold text-neutral-200 hover:border-orange-500/50 hover:bg-orange-500/5 disabled:opacity-50">Reject + feedback</button>
                </div>}
              </div>}
            </section>
            <p className="mt-4 text-center text-[10px] text-neutral-600">Your response is sent securely to the developer.</p>
          </>
        ) : <section className="rounded-2xl border border-[#333] bg-[#1c1c1c] p-8 text-center"><h1 className="text-lg font-semibold">Proposal unavailable</h1><p className="mt-2 text-sm text-neutral-400">{error || "Ask the developer for a new proposal link."}</p></section>}
        {error && proposal && <p role="alert" className="mt-4 rounded-lg border border-rose-500/20 bg-rose-500/5 px-4 py-3 text-xs text-rose-300">{error}</p>}
      </div>
    </main>
  );
}
