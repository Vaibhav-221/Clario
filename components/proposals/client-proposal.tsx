"use client";

import { useEffect, useState } from "react";
import { PROPOSAL_FIELDS, type ProposalContent, type ProposalStatus } from "@/lib/proposal-types";

type View = { projectName: string; clientName: string; content: ProposalContent; status: ProposalStatus; version: number };

export function ClientProposal({ token }: { token: string }) {
  const [view, setView] = useState<View | null>(null);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void fetch(`/api/client/proposal/${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        setView(result);
      })
      .catch((e: Error) => setError(e.message));
  }, [token]);

  const decide = async (decision: "approve" | "changes") => {
    if (decision === "approve" && !view) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/client/proposal/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, comment, version: view!.version }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setView({ ...view!, status: result.status });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#111] px-4 py-10 text-[#f5f5f0]">
      <div className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-[#333] bg-[#1c1c1c] p-6">
        {!view ? <p>{error || "Loading your proposal…"}</p> : (
          <>
            <h1 className="text-2xl font-semibold">Proposal for {view.projectName}</h1>
            <p className="text-sm text-neutral-400">Hi {view.clientName}, review the details below.</p>
            {PROPOSAL_FIELDS.map(([key, label]) => (
              <section key={key}>
                <h2 className="text-xs font-semibold uppercase text-orange-400">{label}</h2>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{view.content[key] || "Not specified"}</p>
              </section>
            ))}
            {view.status === "sent" ? (
              <div className="space-y-3 border-t border-[#333] pt-4">
                <textarea aria-label="Requested changes" value={comment} maxLength={2000} rows={3} onChange={(e) => setComment(e.target.value)} placeholder="Need changes? Write them here." className="w-full rounded-lg border border-[#383838] bg-[#151515] p-3 text-sm" />
                <div className="flex gap-3">
                  <button disabled={busy} onClick={() => void decide("approve")} className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-[#111] disabled:opacity-60">Approve proposal</button>
                  <button disabled={busy || !comment.trim()} onClick={() => void decide("changes")} className="rounded-lg border border-[#555] px-4 py-2 text-sm disabled:opacity-50">Request changes</button>
                </div>
              </div>
            ) : (
              <p className="border-t border-[#333] pt-4 text-sm font-semibold">
                {view.status === "approved" ? "You approved this proposal." : "Your change request was sent."}
              </p>
            )}
            {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
          </>
        )}
      </div>
    </main>
  );
}
