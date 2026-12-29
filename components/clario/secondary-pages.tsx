"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  FileText,
  Filter,
  MessageCircle,
  Plus,
  Trash2,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-provider";
import { RequirementAnalyzer } from "./requirement-analyzer";
import { ProjectRow, StatusBadge } from "./overview";
import type { Project, ProjectStatus } from "./types";

export function ProjectsPage({
  projects,
  projectsLoading,
  searchValue,
  onSearchChange,
  onCreateProject,
  onDeleteProject,
}: {
  projects: Project[];
  projectsLoading: boolean;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onCreateProject: () => void;
  onDeleteProject: (projectId: string) => Promise<void>;
}) {
  const [filter, setFilter] = useState<"All" | ProjectStatus>("All");
  const filteredProjects = useMemo(() => {
    const query = searchValue.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesQuery =
        !query ||
        project.name.toLowerCase().includes(query) ||
        project.client.toLowerCase().includes(query);
      return matchesQuery && (filter === "All" || project.status === filter);
    });
  }, [filter, projects, searchValue]);
  const filters: Array<"All" | ProjectStatus> = [
    "All",
    "In Progress",
    "Planning",
    "Pending Approval",
    "Completed",
  ];

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="WORKSPACE"
        title="My projects"
        description="One place to keep every client engagement moving."
        action={
          <Button onClick={onCreateProject} className="h-10 gap-2 px-4">
            <Plus className="size-4" />
            New project
          </Button>
        }
      />
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-4 sm:p-5 lg:flex-row lg:items-center">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
            {filters.map((item) => (
              <button
                type="button"
                key={item}
                onClick={() => setFilter(item)}
                className={`whitespace-nowrap rounded-lg px-3 py-2 text-[11px] font-medium transition ${
                  filter === item
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                }`}
              >
                {item}
                {item === "All" && (
                  <span className="ml-1.5 text-[10px] opacity-60">
                    {projects.length}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="relative w-full lg:max-w-[250px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Search project list"
              placeholder="Search projects..."
              value={searchValue}
              onChange={(event) => onSearchChange(event.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-700 outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>
        {projectsLoading ? (
          <div aria-label="Loading projects" aria-busy="true" className="animate-pulse space-y-4 p-5">
            {[0, 1, 2, 3].map((item) => <div key={item} className="flex items-center gap-4 border-b border-slate-100 py-3 last:border-0"><span className="size-10 rounded-lg bg-slate-100" /><div className="flex-1 space-y-2"><div className="h-3 w-2/5 rounded bg-slate-100" /><div className="h-2.5 w-1/4 rounded bg-slate-100" /></div><div className="h-6 w-20 rounded-full bg-slate-100" /></div>)}
          </div>
        ) : filteredProjects.length > 0 ? (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[720px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-medium uppercase tracking-[0.08em] text-slate-400">
                    <th className="px-6 py-3 font-medium">Project</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Progress</th>
                    <th className="px-4 py-3 font-medium">Last updated</th>
                    <th className="w-10 px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filteredProjects.map((project) => (
                    <ProjectRow key={project.id} project={project} onDelete={() => { void onDeleteProject(project.id).catch((error: Error) => window.alert(error.message)); }} />
                  ))}
                </tbody>
              </table>
            </div>
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredProjects.map((project) => (
                <div key={project.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-medium text-slate-800">
                        {project.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {project.client} · {project.category}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <StatusBadge status={project.status} />
                      <button type="button" aria-label={`Delete ${project.name}`} onClick={() => { if (window.confirm(`Delete “${project.name}”? This permanently removes its proposal, analysis, and plan data.`)) void onDeleteProject(project.id).catch((error: Error) => window.alert(error.message)); }} className="inline-flex size-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600">
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>{project.progress}% complete</span>
                    <span>Updated {project.updated}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <span
                      className="block h-full rounded-full bg-indigo-500"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <EmptyState
            title="No projects match this view"
            detail="Try a different search or status filter."
          />
        )}
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-[11px] text-slate-500">
          <span>
            Showing {filteredProjects.length} of {projects.length} projects
          </span>
          <Filter className="size-3.5" />
        </div>
      </div>
    </div>
  );
}

export function AnalyzerPage({ projects, onCreateProject }: { projects: Project[]; onCreateProject: () => void }) {
  return <RequirementAnalyzer projects={projects} onCreateProject={onCreateProject} />;
}

export function ProposalsPage() {
  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="CLIENT ALIGNMENT"
        title="Proposals"
        description="Share clear scope, pricing, and expectations with clients."
      />
      <section className="rounded-xl border border-slate-200 bg-white">
        <EmptyState
          title="No proposals yet"
          detail="Proposals will appear here when you create one for a project."
        />
      </section>
    </div>
  );
}

export function PlannerPage() {
  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="DELIVERY WORKSPACE"
        title="Project planner"
        description="Turn approved scope into phases, tasks, and progress."
      />
      <section className="rounded-xl border border-slate-200 bg-white">
        <EmptyState
          title="No project plans yet"
          detail="A project plan will appear here once work has been approved and added to the planner."
        />
      </section>
    </div>
  );
}

export function FeedbackPage() {
  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="CLIENT COLLABORATION"
        title="Client feedback"
        description="Keep decisions, clarifications, and change requests in context."
      />
      <section className="rounded-xl border border-slate-200 bg-white">
        <EmptyState
          title="No client feedback yet"
          detail="Client replies and project feedback will appear here."
        />
      </section>
    </div>
  );
}

export function SettingsPage() {
  const { user } = useAuth();
  const displayName = user?.displayName?.trim() || user?.email?.split("@")[0] || "Developer";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="ACCOUNT"
        title="Settings"
        description="Your developer account details."
      />
      <section className="max-w-3xl rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900">Your profile</h2>
        <div className="mt-4 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-[#e9e7ff] text-xs font-semibold text-indigo-700">
            {initials}
          </span>
          <div>
            <p className="text-xs font-medium text-slate-800">{displayName}</p>
            <p className="mt-1 text-[11px] text-slate-500">
              {user?.email}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export function HelpPage({
  onNavigate,
}: {
  onNavigate: (page: "feedback") => void;
}) {
  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="WE’RE HERE TO HELP"
        title="Help & support"
        description="A few helpful starting points for your Clario workspace."
      />
      <div className="grid max-w-4xl gap-4 sm:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <FileText className="size-4" />
          </div>
          <h2 className="mt-4 text-sm font-semibold text-slate-900">
            Getting started
          </h2>
          <p className="mt-1.5 text-xs leading-5 text-slate-500">
            Create a project, capture the client&apos;s goals, then use your
            plan to agree on a clear next step.
          </p>
          <Button
            variant="ghost"
            onClick={() => onNavigate("feedback")}
            className="mt-3 h-8 gap-1.5 px-2 text-xs text-indigo-600"
          >
            View client feedback <ArrowRight className="size-3.5" />
          </Button>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex size-9 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
            <MessageCircle className="size-4" />
          </div>
          <h2 className="mt-4 text-sm font-semibold text-slate-900">
            Contact support
          </h2>
          <p className="mt-1.5 text-xs leading-5 text-slate-500">
            Need a hand with your workspace? Reach out to the Clario team and
            we&apos;ll help you find your way.
          </p>
          <a
            href="mailto:support@clario.app"
            className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50"
          >
            Email support <ArrowRight className="size-3.5" />
          </a>
        </article>
      </div>
    </div>
  );
}

function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-indigo-600">
          {eyebrow}
        </p>
        <h1 className="text-[27px] font-semibold tracking-[-0.04em] text-slate-900">
          {title}
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">{description}</p>
      </div>
      {action}
    </section>
  );
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="flex flex-col items-center px-5 py-12 text-center">
      <div className="flex size-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
        <FileText className="size-5" />
      </div>
      <h3 className="mt-3 text-sm font-medium text-slate-800">{title}</h3>
      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">{detail}</p>
    </div>
  );
}
