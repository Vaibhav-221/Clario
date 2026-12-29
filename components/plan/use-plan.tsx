"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { useDashboardState } from "@/components/clario/workspace";

export function ProjectPicker({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children: (projectId: string) => ReactNode }) {
  const { projects, projectsLoading } = useDashboardState();
  const [selected, setSelected] = useState("");
  const projectId = projects.some((p) => p.id === selected) ? selected : (projects[0]?.id ?? "");
  return (
    <div className="space-y-5">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-indigo-600">{eyebrow}</p>
          <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
        {projectId && (
          <label className="text-xs font-medium text-slate-600 sm:w-80">Project
            <select value={projectId} onChange={(e) => setSelected(e.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700">
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.client}</option>)}
            </select>
          </label>
        )}
      </header>
      {projectsLoading ? <div aria-label={`Loading ${title.toLowerCase()}`} aria-busy="true" className="animate-pulse grid gap-4 xl:grid-cols-2"><div className="h-24 rounded-xl bg-slate-100"/><div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">{[0,1,2].map((item)=><div key={item} className="h-16 rounded-lg bg-slate-100"/>)}</div></div> : projectId ? <div key={projectId}>{children(projectId)}</div> : <p className="text-sm text-slate-500">Create a project first.</p>}
    </div>
  );
}

export function usePlanApi(projectId: string) {
  const { user } = useAuth();
  const call = async (method: string, body?: unknown) => {
    const response = await fetch(`/api/projects/${projectId}/plan`, {
      method,
      headers: { Authorization: `Bearer ${await user!.getIdToken()}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok) {
      const error = new Error(result.error || "Could not load this project plan.") as Error & { status: number };
      error.status = response.status;
      throw error;
    }
    return result;
  };
  return { user, call };
}

export function useAutoRefresh(refresh: () => void, milliseconds = 20_000) {
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  });
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") latest.current();
    }, milliseconds);
    return () => window.clearInterval(timer);
  }, [milliseconds]);
}
