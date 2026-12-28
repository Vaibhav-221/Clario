"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock3,
  FileText,
  Filter,
  Lightbulb,
  MessageCircle,
  Plus,
  Search,
  Send,
  Sparkles,
  Target,
  WandSparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-provider";
import { ProjectRow, StatusBadge } from "./overview";
import type { Project, ProjectStatus } from "./types";

export function ProjectsPage({
  projects,
  searchValue,
  onSearchChange,
  onCreateProject,
}: {
  projects: Project[];
  searchValue: string;
  onSearchChange: (value: string) => void;
  onCreateProject: () => void;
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
        {filteredProjects.length > 0 ? (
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
                    <ProjectRow key={project.id} project={project} />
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
                    <StatusBadge status={project.status} />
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

export function AnalyzerPage() {
  const [request, setRequest] = useState("");
  const [analyzed, setAnalyzed] = useState(false);
  const [error, setError] = useState("");

  const analyze = () => {
    if (!request.trim()) {
      setError("Paste a client request to see a sample analysis.");
      setAnalyzed(false);
      return;
    }
    setError("");
    setAnalyzed(true);
  };

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="AI WORKSPACE"
        title="Requirement analyzer"
        description="Turn an early client brief into a shared understanding of the work."
      />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <WandSparkles className="size-[17px]" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Client&apos;s original request
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Start with the client&apos;s own words.
              </p>
            </div>
          </div>
          <label htmlFor="client-request" className="sr-only">
            Paste client requirement
          </label>
          <textarea
            id="client-request"
            value={request}
            onChange={(event) => {
              setRequest(event.target.value);
              setError("");
            }}
            placeholder="Paste a client email, call notes, or project brief here..."
            rows={12}
            className="mt-5 w-full resize-y rounded-lg border border-slate-200 bg-slate-50/60 p-4 text-sm leading-6 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white focus:ring-2 focus:ring-indigo-100"
          />
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[10px] text-slate-400">
              {request.length} characters
            </span>
            {error && (
              <span role="alert" className="text-xs text-red-600">
                {error}
              </span>
            )}
          </div>
          <Button
            onClick={analyze}
            className="mt-4 h-10 w-full gap-2 sm:w-auto sm:px-5"
          >
            <Sparkles className="size-4" />
            Analyze requirements
          </Button>
          <p className="mt-3 text-[10px] leading-4 text-slate-400">
            Demo preview only — your text stays in this browser and no AI
            service is connected.
          </p>
        </section>

        <section className="min-h-[380px] rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                <Sparkles className="size-[17px]" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Requirement insights
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {analyzed ? "Sample analysis" : "Your structured brief"}
                </p>
              </div>
            </div>
            {analyzed && (
              <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-medium text-violet-700">
                Demo
              </span>
            )}
          </div>
          {analyzed ? (
            <div className="mt-6 space-y-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Project summary
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-700">
                  A digital product shaped around the client&apos;s request,
                  with an initial focus on the core user experience and
                  delivery-ready scope.
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Suggested requirements
                </p>
                <ul className="mt-2 space-y-2.5">
                  {[
                    "Clarify primary users and their key goals",
                    "Define core workflows and required screens",
                    "Agree on launch scope, timeline, and success criteria",
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex gap-2.5 text-xs leading-5 text-slate-600"
                    >
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-amber-100 bg-amber-50/60 p-3.5">
                <p className="flex items-center gap-2 text-xs font-medium text-amber-800">
                  <Lightbulb className="size-4" />
                  Clarify with your client
                </p>
                <p className="mt-1.5 text-xs leading-5 text-amber-800/80">
                  Ask which features are essential for the first release and
                  what content they can provide.
                </p>
              </div>
              <Button variant="outline" className="h-9 gap-2 text-xs">
                Create project plan <ArrowRight className="size-3.5" />
              </Button>
            </div>
          ) : (
            <div className="flex min-h-[295px] flex-col items-center justify-center px-5 text-center">
              <div className="relative flex size-16 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50/70 text-indigo-500">
                <Sparkles className="size-7" strokeWidth={1.5} />
                <span className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-white bg-indigo-300" />
              </div>
              <h3 className="mt-5 text-sm font-medium text-slate-800">
                Clarity starts with a good brief
              </h3>
              <p className="mt-2 max-w-[270px] text-xs leading-5 text-slate-500">
                Paste a client request on the left to see how it could become
                structured, actionable requirements.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

const proposals = [
  {
    name: "E-commerce Website",
    client: "Rahul Sharma",
    status: "Pending Approval",
    amount: "₹85,000",
    updated: "Sent 2 days ago",
    initials: "RS",
  },
  {
    name: "Portfolio Website",
    client: "Ananya Verma",
    status: "Revision Requested",
    amount: "₹32,000",
    updated: "Updated yesterday",
    initials: "AV",
  },
  {
    name: "Restaurant Management System",
    client: "Arjun Mehta",
    status: "Draft",
    amount: "₹1,40,000",
    updated: "Edited Mar 20",
    initials: "AM",
  },
  {
    name: "Learning Management Platform",
    client: "Priya Singh",
    status: "Approved",
    amount: "₹2,10,000",
    updated: "Approved Mar 18",
    initials: "PS",
  },
];

export function ProposalsPage() {
  const [filter, setFilter] = useState("All proposals");
  const filters = [
    "All proposals",
    "Draft",
    "Pending Approval",
    "Approved",
    "Revision Requested",
  ];
  const filtered =
    filter === "All proposals"
      ? proposals
      : proposals.filter((proposal) => proposal.status === filter);

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="CLIENT ALIGNMENT"
        title="Proposals"
        description="Share clear scope, pricing, and expectations with clients."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <MiniMetric label="Awaiting response" value="3" color="text-amber-600" />
        <MiniMetric label="Approved this month" value="4" color="text-emerald-600" />
        <MiniMetric label="Draft proposals" value="2" color="text-indigo-600" />
      </div>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex gap-1 overflow-x-auto border-b border-slate-100 px-4 pt-3 sm:px-5">
          {filters.map((item) => (
            <button
              type="button"
              key={item}
              onClick={() => setFilter(item)}
              className={`whitespace-nowrap border-b-2 px-3 py-3 text-[11px] font-medium transition ${
                filter === item
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="divide-y divide-slate-100">
          {filtered.map((proposal) => (
            <div
              key={proposal.name}
              className="flex flex-col gap-4 px-4 py-4 transition hover:bg-slate-50/50 sm:flex-row sm:items-center sm:px-5"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-600">
                {proposal.initials}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-xs font-semibold text-slate-800">
                    {proposal.name}
                  </h3>
                  <ProposalBadge status={proposal.status} />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {proposal.client} <span className="px-1.5 text-slate-300">·</span>{" "}
                  {proposal.updated}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <span className="text-sm font-semibold text-slate-800">
                  {proposal.amount}
                </span>
                <Button
                  variant="outline"
                  className="h-8 gap-1.5 px-3 text-[11px]"
                >
                  View <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <EmptyState
              title="Nothing in this stage"
              detail="Proposals will appear here as you create them."
            />
          )}
        </div>
      </section>
    </div>
  );
}

const initialTasks = [
  { title: "Confirm project goals and audience", phase: "Discovery", done: true },
  { title: "Approve feature scope with client", phase: "Discovery", done: true },
  { title: "Create wireframes for key screens", phase: "Design", done: false },
  { title: "Review visual direction with client", phase: "Design", done: false },
  { title: "Build core application flows", phase: "Development", done: false },
  { title: "Run QA and prepare launch", phase: "Delivery", done: false },
];

export function PlannerPage() {
  const [tasks, setTasks] = useState(initialTasks);
  const doneCount = tasks.filter((task) => task.done).length;
  const toggleTask = (index: number) => {
    setTasks((current) =>
      current.map((task, taskIndex) =>
        taskIndex === index ? { ...task, done: !task.done } : task,
      ),
    );
  };
  const phases = [...new Set(tasks.map((task) => task.phase))];

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="DELIVERY WORKSPACE"
        title="Project planner"
        description="A clear path from first conversation to a confident launch."
      />
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                E-commerce Website
              </h2>
              <StatusBadge status="In Progress" />
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Rahul Sharma <span className="px-1.5 text-slate-300">·</span>{" "}
              Target launch Apr 30, 2025
            </p>
          </div>
          <div className="min-w-36">
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>Overall progress</span>
              <span className="font-medium text-slate-700">
                {Math.round((doneCount / tasks.length) * 100)}%
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <span
                className="block h-full rounded-full bg-indigo-500 transition-all"
                style={{ width: `${(doneCount / tasks.length) * 100}%` }}
              />
            </div>
          </div>
        </div>
        <div className="mt-7 grid gap-4 lg:grid-cols-4">
          {phases.map((phase, phaseIndex) => {
            const phaseTasks = tasks
              .map((task, index) => ({ ...task, index }))
              .filter((task) => task.phase === phase);
            const phaseDone = phaseTasks.every((task) => task.done);
            return (
              <div key={phase} className="relative">
                {phaseIndex < phases.length - 1 && (
                  <span className="absolute left-8 top-[17px] hidden h-px w-[calc(100%-1.5rem)] bg-slate-200 lg:block" />
                )}
                <div className="relative flex items-center gap-2.5">
                  <span
                    className={`flex size-[34px] items-center justify-center rounded-full border ${
                      phaseDone
                        ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                        : "border-indigo-200 bg-indigo-50 text-indigo-600"
                    }`}
                  >
                    {phaseDone ? (
                      <Check className="size-4" />
                    ) : (
                      <span className="text-[11px] font-semibold">
                        0{phaseIndex + 1}
                      </span>
                    )}
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      {phase}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      {phaseTasks.filter((task) => task.done).length}/
                      {phaseTasks.length} tasks
                    </p>
                  </div>
                </div>
                <div className="mt-4 space-y-2 rounded-lg border border-slate-100 bg-slate-50/60 p-2">
                  {phaseTasks.map((task) => (
                    <button
                      type="button"
                      key={task.title}
                      onClick={() => toggleTask(task.index)}
                      aria-pressed={task.done}
                      className="flex w-full items-start gap-2.5 rounded-md p-2 text-left transition hover:bg-white"
                    >
                      {task.done ? (
                        <CheckCircle2 className="mt-px size-4 shrink-0 text-emerald-500" />
                      ) : (
                        <Circle className="mt-px size-4 shrink-0 text-slate-300" />
                      )}
                      <span
                        className={`text-[11px] leading-4 ${
                          task.done
                            ? "text-slate-400 line-through"
                            : "text-slate-700"
                        }`}
                      >
                        {task.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Target className="size-4" />
          </span>
          <div>
            <h3 className="text-xs font-semibold text-slate-800">
              Next milestone
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Wireframes ready for review
            </p>
            <p className="mt-2 flex items-center gap-1 text-[10px] text-slate-400">
              <Clock3 className="size-3" /> Due Apr 4
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <MessageCircle className="size-4" />
          </span>
          <div>
            <h3 className="text-xs font-semibold text-slate-800">
              Client check-in
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Confirm product categories and copy
            </p>
            <p className="mt-2 text-[10px] text-slate-400">Waiting for Rahul</p>
          </div>
        </div>
      </section>
    </div>
  );
}

const feedbackItems = [
  {
    initials: "AV",
    name: "Ananya Verma",
    project: "Portfolio Website",
    time: "2 hours ago",
    type: "Requirement clarification",
    text: "Could we add a small section for the workshops I’ve hosted? I’d like to include the date and a few photos for each one.",
    status: "Needs reply",
    color: "bg-violet-50 text-violet-700",
  },
  {
    initials: "RS",
    name: "Rahul Sharma",
    project: "E-commerce Website",
    time: "Yesterday",
    type: "Change request",
    text: "The product filters look great. Can we also add a filter for availability so customers can hide out-of-stock items?",
    status: "In review",
    color: "bg-amber-50 text-amber-700",
  },
  {
    initials: "PS",
    name: "Priya Singh",
    project: "Learning Management Platform",
    time: "Mar 21, 2025",
    type: "Milestone feedback",
    text: "The course dashboard is looking exactly how I imagined it. The progress overview is especially helpful.",
    status: "Resolved",
    color: "bg-emerald-50 text-emerald-700",
  },
];

export function FeedbackPage() {
  const [filter, setFilter] = useState("All feedback");
  const visible =
    filter === "All feedback"
      ? feedbackItems
      : feedbackItems.filter((item) => item.status === filter);
  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="CLIENT COLLABORATION"
        title="Client feedback"
        description="Keep decisions, clarifications, and change requests in context."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <MiniMetric label="Needs your reply" value="2" color="text-amber-600" />
        <MiniMetric label="In review" value="1" color="text-indigo-600" />
        <MiniMetric label="Resolved this month" value="8" color="text-emerald-600" />
      </div>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Recent conversations
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              A shared record of client decisions.
            </p>
          </div>
          <select
            aria-label="Filter feedback"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-600 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
          >
            <option>All feedback</option>
            <option>Needs reply</option>
            <option>In review</option>
            <option>Resolved</option>
          </select>
        </div>
        <div className="divide-y divide-slate-100">
          {visible.map((item) => (
            <article key={item.name} className="p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#e9e7ff] text-[10px] font-semibold text-indigo-700">
                  {item.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="text-xs font-semibold text-slate-800">
                      {item.name}
                    </p>
                    <span className="text-[10px] text-slate-300">·</span>
                    <p className="text-[10px] text-slate-500">{item.project}</p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-medium ${item.color}`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                    <span>{item.type}</span>
                    <span>·</span>
                    <span>{item.time}</span>
                  </div>
                  <p className="mt-3 max-w-3xl text-xs leading-5 text-slate-600">
                    “{item.text}”
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Button variant="outline" className="h-8 gap-1.5 px-3 text-[10px]">
                      <Send className="size-3" /> Reply
                    </Button>
                    <Button variant="ghost" className="h-8 gap-1.5 px-3 text-[10px] text-slate-500">
                      View project <ArrowRight className="size-3" />
                    </Button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export function SettingsPage() {
  const { user } = useAuth();
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [weeklySummary, setWeeklySummary] = useState(false);
  const displayName = user?.displayName?.trim() || user?.email?.split("@")[0] || "Developer";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="PREFERENCES"
        title="Settings"
        description="Manage your workspace preferences."
      />
      <section className="max-w-3xl rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Notifications
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Choose what updates you receive.
          </p>
        </div>
        <div className="divide-y divide-slate-100 px-5">
          <PreferenceToggle
            title="Project and client updates"
            detail="Get notified when clients respond or project details change."
            checked={emailUpdates}
            onChange={setEmailUpdates}
          />
          <PreferenceToggle
            title="Weekly workspace summary"
            detail="A concise recap of your projects and upcoming milestones."
            checked={weeklySummary}
            onChange={setWeeklySummary}
          />
        </div>
        <div className="border-t border-slate-100 px-5 py-4">
          <p className="text-[10px] leading-4 text-slate-400">
            Preferences are a local demo and are not saved between sessions.
          </p>
        </div>
      </section>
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
      <p className="max-w-4xl rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-[11px] leading-5 text-slate-500">
        This demo uses sample project data and local-only interactions. Account
        and support features are not connected to a backend.
      </p>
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

function PreferenceToggle({
  title,
  detail,
  checked,
  onChange,
}: {
  title: string;
  detail: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-4">
      <span>
        <span className="block text-xs font-medium text-slate-800">{title}</span>
        <span className="mt-1 block text-[11px] leading-4 text-slate-500">
          {detail}
        </span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 shrink-0 accent-indigo-600"
      />
    </label>
  );
}

function MiniMetric({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-2 text-2xl font-semibold tracking-tight ${color}`}>
        {value}
      </p>
    </div>
  );
}

function ProposalBadge({ status }: { status: string }) {
  const style: Record<string, string> = {
    Draft: "bg-slate-100 text-slate-600",
    "Pending Approval": "bg-amber-50 text-amber-700",
    Approved: "bg-emerald-50 text-emerald-700",
    "Revision Requested": "bg-orange-50 text-orange-700",
  };
  return (
    <span className={`rounded-full px-2.5 py-1 text-[9px] font-medium ${style[status]}`}>
      {status}
    </span>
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
