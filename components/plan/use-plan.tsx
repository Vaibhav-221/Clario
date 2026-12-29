"use client";

import { useState, type ReactNode } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { useDashboardState } from "@/components/clario/workspace";

export function ProjectPicker({ title, children }: { title: string; children: (projectId: string) => ReactNode }) {
  const { projects } = useDashboardState();
  const [selected, setSelected] = useState("");
  const projectId = projects.some((p) => p.id === selected) ? selected : (projects[0]?.id ?? "");
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
      {projectId ? (
        <>
          <select aria-label="Project" value={projectId} onChange={(e) => setSelected(e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700">
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.client}</option>)}
          </select>
          <div key={projectId}>{children(projectId)}</div>
        </>
      ) : <p className="text-sm text-slate-500">Create a project first.</p>}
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
    if (!response.ok) throw new Error(result.error);
    return result;
  };
  return { user, call };
}
