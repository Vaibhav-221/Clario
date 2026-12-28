export type PageKey =
  | "overview"
  | "projects"
  | "analyzer"
  | "proposals"
  | "planner"
  | "feedback"
  | "settings"
  | "help";

export const pagePaths: Record<PageKey, string> = {
  overview: "/dashboard",
  projects: "/dashboard/projects",
  analyzer: "/dashboard/analyzer",
  proposals: "/dashboard/proposals",
  planner: "/dashboard/planner",
  feedback: "/dashboard/feedback",
  settings: "/dashboard/settings",
  help: "/dashboard/help",
};

export type ProjectStatus =
  | "In Progress"
  | "Pending Approval"
  | "Planning"
  | "Completed";

export interface Project {
  id: string;
  name: string;
  client: string;
  status: ProjectStatus;
  progress: number;
  updated: string;
  category: string;
  description?: string;
  deadline?: string;
}

export type ProjectAnalysisStatus = "draft" | "approved";

export interface NewProject {
  name: string;
  client: string;
  description: string;
  category: string;
  deadline: string;
}
