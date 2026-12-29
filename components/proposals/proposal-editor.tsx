"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { useDashboardState } from "@/components/clario/workspace";
import { Button } from "@/components/ui/button";
import { PROPOSAL_FIELDS, type ProposalContent, type ProposalStatus } from "@/lib/proposal-types";

const labels: Record<ProposalStatus, string> = {
  draft: "Draft",
  sent: "Waiting for the client",
  approved: "Approved by the client",
  changes_requested: "Client asked for changes",
};

export function ProposalEditor() {
  const { projects } = useDashboardState();
  const requested = useSearchParams().get("projectId");
  const [selected, setSelected] = useState("");
  const wanted = selected || requested;
  const projectId = projects.some((p) => p.id === wanted) ? wanted! : (projects[0]?.id ?? "");

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold text-slate-900">Proposals</h1>
      {projectId ? (
        <>
          <select aria-label="Project" value={projectId} onChange={(e) => setSelected(e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700">
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.client}</option>)}
          </select>
          <ProposalForm key={projectId} projectId={projectId} />
        </>
      ) : <p className="text-sm text-slate-500">Create a project first.</p>}
    </div>
  );
}

function ProposalForm({ projectId }: { projectId: string }) {
  const { user } = useAuth();
  const [content, setContent] = useState<ProposalContent | null>(null);
  const [status, setStatus] = useState<ProposalStatus>("draft");
  const [comment, setComment] = useState("");
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const call = async (method: string, body?: unknown) => {
    const response = await fetch(`/api/projects/${projectId}/proposal`, {
      method,
      headers: { Authorization: `Bearer ${await user!.getIdToken()}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    return result;
  };

  const load = () => {
    if (!user) return;
    void call("GET")
      .then((result) => {
        setContent(result.content);
        setStatus(result.status);
        setComment(result.comment);
        setMessage("");
      })
      .catch((error: Error) => setMessage(error.message));
  };
  // Load once per project and signed-in user.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [projectId, user]);

  const save = async (share: boolean) => {
    setBusy(true);
    setMessage("");
    try {
      const result = await call(share ? "POST" : "PUT", { content });
      setStatus(result.status);
      setUrl(result.url ?? "");
      setMessage(share ? "Copy this link and send it to your client." : "Draft saved.");
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!content) return <p className="text-sm text-slate-500">{message || "Loading…"}</p>;
  const locked = status === "approved";

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3 text-sm font-medium text-slate-800">
        <span>{labels[status]}</span>
        <Button variant="outline" onClick={load}>Refresh</Button>
      </div>
      {comment && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{comment}</p>}
      {PROPOSAL_FIELDS.map(([key, label]) => (
        <label key={key} className="block text-xs font-medium text-slate-600">
          {label}
          <textarea
            rows={key === "scope" ? 8 : 2}
            maxLength={8000}
            disabled={locked}
            value={content[key]}
            onChange={(e) => { setContent({ ...content, [key]: e.target.value }); setUrl(""); }}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-800 disabled:opacity-60"
          />
        </label>
      ))}
      {!locked && (
        <div className="flex gap-2">
          <Button variant="outline" disabled={busy} onClick={() => void save(false)}>Save draft</Button>
          <Button disabled={busy} onClick={() => void save(true)}>{status === "draft" ? "Send to client" : "Save and create new link"}</Button>
        </div>
      )}
      {message && <p role="status" className="text-sm text-slate-600">{message}</p>}
      {url && <input readOnly aria-label="Client proposal link" value={url} onFocus={(e) => e.target.select()} className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-700" />}
    </div>
  );
}
