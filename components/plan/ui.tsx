import type { ReactNode } from "react";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";

export const field = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none";

export function Panel({ title, detail, action, children }: { title: string; detail?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {detail && <p className="mt-0.5 text-xs text-slate-500">{detail}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function ApprovalGate({ projectId, feedback = false }: { projectId: string; feedback?: boolean }) {
  return <section className="planner-approval-gate rounded-2xl border border-neutral-700 bg-neutral-900 p-6 shadow-sm sm:p-8">
    <div className="planner-approval-gate-icon flex size-11 items-center justify-center rounded-xl bg-orange-500 text-[#111]"><LockKeyhole className="size-5"/></div>
    <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#f97316]">Proposal approval required</p>
    <h2 className="mt-1 text-xl font-semibold text-white">{feedback ? "Client feedback opens after approval" : "Turn the approved scope into a plan"}</h2>
    <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-300">{feedback ? "The client feedback workspace becomes available once the client approves this project’s proposal and a plan is ready." : "Once the client approves the proposal, Clario can break its agreed scope and deliverables into ordered phases and practical tasks."}</p>
    <Link href={`/dashboard/proposals?projectId=${encodeURIComponent(projectId)}`} className="planner-approval-gate-link mt-5 inline-flex h-9 items-center justify-center rounded-lg bg-orange-500 px-4 text-sm font-semibold text-[#111] transition hover:bg-orange-400">Review proposal</Link>
  </section>;
}

export function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function Bar({ label, percent, value }: { label: string; percent: number; value: string }) {
  return (
    <div>
      <div className="flex justify-between gap-3 text-xs text-slate-600">
        <span className="min-w-0 truncate">{label}</span>
        <span className="shrink-0">{value}</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-indigo-500" style={{ width: `${Math.min(Math.max(percent, 0), 100)}%` }} />
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ items, active, onChange }: { items: readonly (readonly [T, string])[]; active: T; onChange: (key: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map(([key, label]) => (
        <button key={key} type="button" aria-pressed={active === key} onClick={() => onChange(key)} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${active === key ? "border-transparent bg-indigo-600" : "border-slate-200 text-slate-500"}`}>
          {label}
        </button>
      ))}
    </div>
  );
}
