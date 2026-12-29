import {
  ArrowRight,
  CircleDashed,
  Clock3,
  FileCheck2,
  FolderKanban,
  MoreHorizontal,
  Plus,
  Trash2,
  Sparkles,
  Target,
  WandSparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PageKey, Project, ProjectStatus } from "./types";

interface OverviewProps {
  projects: Project[];
  projectsLoading: boolean;
  developerName: string;
  onCreateProject: () => void;
  onNavigate: (page: PageKey) => void;
}

export function Overview({
  projects,
  projectsLoading,
  developerName,
  onCreateProject,
  onNavigate,
}: OverviewProps) {
  const metrics = [
    { label: "Total projects", value: projects.length, context: "In your workspace", icon: FolderKanban, iconClass: "bg-indigo-50 text-indigo-600" },
    { label: "Active projects", value: projects.filter((project) => project.status === "In Progress").length, context: "Currently in development", icon: CircleDashed, iconClass: "bg-sky-50 text-sky-600" },
    { label: "Pending approvals", value: projects.filter((project) => project.status === "Pending Approval").length, context: "Waiting for a decision", icon: Clock3, iconClass: "bg-amber-50 text-amber-600" },
    { label: "Completed projects", value: projects.filter((project) => project.status === "Completed").length, context: "Marked complete", icon: FileCheck2, iconClass: "bg-emerald-50 text-emerald-600" },
  ];
  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-medium text-slate-500">
            YOUR WORKSPACE AT A GLANCE
          </p>
          <h2 className="text-[26px] font-semibold tracking-[-0.04em] text-slate-900 sm:text-[30px]">
            Welcome back, {developerName}{" "}
            <span aria-hidden="true" className="text-[25px]">
              👋
            </span>
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Here&apos;s what&apos;s happening with your projects today.
          </p>
        </div>
        <Button
          onClick={onCreateProject}
          className="h-10 gap-2 self-start rounded-lg px-4 shadow-sm shadow-indigo-200/70 sm:self-auto"
        >
          <Plus className="size-4" />
          Create new project
        </Button>
      </section>

      <section
        aria-label="Project overview"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <article
              key={metric.label}
              className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.025)] transition hover:border-slate-300 hover:shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div className={`flex size-9 items-center justify-center rounded-lg ${metric.iconClass}`}>
                  <Icon className="size-[17px]" strokeWidth={1.9} />
                </div>
              </div>
              <p className="mt-4 text-[13px] font-medium text-slate-500">
                {metric.label}
              </p>
              <div className="mt-0.5 flex items-end justify-between">
                <p className="text-[27px] font-semibold tracking-[-0.04em] text-slate-900">
                  {projectsLoading ? "—" : metric.value}
                </p>
                <p className="pb-1 text-[10px] text-slate-400">{metric.context}</p>
              </div>
            </article>
          );
        })}
      </section>

      <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.9fr)]">
        <div className="min-w-0 rounded-xl border border-slate-200/90 bg-white">
          <div className="flex items-center justify-between gap-3 px-5 py-[18px] sm:px-6">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Recent projects
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Keep an eye on what&apos;s moving forward.
              </p>
            </div>
            <Button
              variant="ghost"
              onClick={() => onNavigate("projects")}
              className="h-8 gap-1.5 px-2 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              View all <ArrowRight className="size-3.5" />
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left">
              <thead>
                <tr className="border-y border-slate-100 bg-slate-50/70 text-[10px] font-medium uppercase tracking-[0.08em] text-slate-400">
                  <th className="px-6 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Progress</th>
                  <th className="px-4 py-3 font-medium">Last updated</th>
                  <th className="w-10 px-4 py-3" aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {projects.slice(0, 4).map((project) => (
                  <ProjectRow key={project.id} project={project} />
                ))}
              </tbody>
            </table>
            {projects.length === 0 && (
              <p className="px-6 py-12 text-center text-sm text-slate-500">
                No projects yet. Create one to get started.
              </p>
            )}
          </div>
        </div>

        <ActivityCard />
      </section>

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.85fr)]">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Quick actions
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Pick up where your project needs you.
              </p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <QuickAction
              icon={<WandSparkles className="size-[17px]" />}
              title="Analyse requirements"
              description="Turn a client brief into a clear scope."
              onClick={() => onNavigate("analyzer")}
            />
            <QuickAction
              icon={<FileCheck2 className="size-[17px]" />}
              title="Create a proposal"
              description="Shape your scope into a proposal."
              onClick={() => onNavigate("proposals")}
            />
            <QuickAction
              icon={<Plus className="size-[17px]" />}
              title="Create a project"
              description="Start a new client engagement."
              onClick={onCreateProject}
            />
            <QuickAction
              icon={<Target className="size-[17px]" />}
              title="View project planner"
              description="Plan milestones and next steps."
              onClick={() => onNavigate("planner")}
            />
          </div>
        </div>
        <div className="relative overflow-hidden rounded-xl border border-indigo-100 bg-[#f4f3ff] p-5 sm:p-6">
          <div className="absolute -right-10 -top-12 size-36 rounded-full border-[22px] border-indigo-100/70" />
          <div className="relative">
            <div className="flex size-9 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm">
              <Sparkles className="size-[17px]" />
            </div>
            <p className="mt-4 text-[17px] font-semibold leading-6 tracking-[-0.02em] text-slate-900">
              Let AI make project planning simpler.
            </p>
            <p className="mt-2 max-w-sm text-xs leading-[1.65] text-slate-600">
              Turn unstructured client requests into clear requirements,
              actionable tasks, and organised project plans.
            </p>
            <Button
              onClick={() => onNavigate("analyzer")}
              className="mt-4 h-9 gap-2 bg-indigo-600 px-3.5 text-xs hover:bg-indigo-700"
            >
              Explore Requirement Analyzer
              <ArrowRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

export function ProjectRow({ project, onDelete }: { project: Project; onDelete?: () => void }) {
  return (
    <tr className="border-b border-slate-100 last:border-0">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11px] font-semibold text-slate-600">
            {project.name
              .split(/\s+/)
              .slice(0, 2)
              .map((word) => word[0])
              .join("")
              .toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs font-medium text-slate-800">
              {project.name}
            </span>
            <span className="mt-1 block truncate text-[10px] text-slate-500">
              {project.client}
            </span>
          </span>
        </div>
      </td>
      <td className="px-4 py-4">
        <StatusBadge status={project.status} />
      </td>
      <td className="px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div
            role="progressbar"
            aria-label={`${project.name} progress`}
            aria-valuenow={project.progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1.5 w-[76px] overflow-hidden rounded-full bg-slate-100"
          >
            <span
              className={`block h-full rounded-full ${
                project.status === "Completed" ? "bg-emerald-500" : "bg-indigo-500"
              }`}
              style={{ width: `${project.progress}%` }}
            />
          </div>
          <span className="text-[11px] tabular-nums text-slate-500">
            {project.progress}%
          </span>
        </div>
      </td>
      <td className="px-4 py-4 text-[11px] text-slate-500">{project.updated}</td>
      <td className="px-4 py-4">
        {onDelete && <details className="relative">
          <summary
            aria-label={`Actions for ${project.name}`}
            className="flex size-7 cursor-pointer list-none items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 [&::-webkit-details-marker]:hidden"
          >
            <MoreHorizontal className="size-4" />
          </summary>
          <div className="absolute right-0 top-8 z-10 w-36 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
            <button type="button" onClick={() => { if (window.confirm(`Delete “${project.name}”? This permanently removes its proposal, analysis, and plan data.`)) onDelete(); }} className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11px] text-red-600 hover:bg-red-50">
              <Trash2 className="size-3.5" /> Delete project
            </button>
          </div>
        </details>}
      </td>
    </tr>
  );
}

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const styles: Record<ProjectStatus, string> = {
    "In Progress": "bg-blue-50 text-blue-700 ring-blue-600/10",
    "Pending Approval": "bg-amber-50 text-amber-700 ring-amber-600/10",
    Planning: "bg-violet-50 text-violet-700 ring-violet-600/10",
    Completed: "bg-emerald-50 text-emerald-700 ring-emerald-600/10",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-medium ring-1 ring-inset ${styles[status]}`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function QuickAction({
  icon,
  title,
  description,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex min-h-[92px] items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-indigo-200 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-100">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold text-slate-800">
          {title}
        </span>
        <span className="mt-1 block text-[11px] leading-4 text-slate-500">
          {description}
        </span>
      </span>
      <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500" />
    </button>
  );
}

function ActivityCard() {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white">
      <div className="px-5 py-[18px] sm:px-6">
        <h3 className="text-sm font-semibold text-slate-900">Recent activity</h3>
        <p className="mt-1 text-xs text-slate-500">
          The latest updates across your projects.
        </p>
      </div>
      <div className="px-5 pb-5 sm:px-6">
        <p className="rounded-lg bg-slate-50 px-3 py-6 text-center text-xs text-slate-500">
          Activity will appear here as you work on projects.
        </p>
      </div>
    </div>
  );
}
