import type { Project } from "./types";

export const initialProjects: Project[] = [
  {
    id: "proj-1",
    name: "E-commerce Website",
    client: "Rahul Sharma",
    status: "In Progress",
    progress: 65,
    updated: "2 hours ago",
    category: "Web development",
  },
  {
    id: "proj-2",
    name: "Portfolio Website",
    client: "Ananya Verma",
    status: "Pending Approval",
    progress: 30,
    updated: "Yesterday",
    category: "Web design",
  },
  {
    id: "proj-3",
    name: "Restaurant Management System",
    client: "Arjun Mehta",
    status: "Planning",
    progress: 15,
    updated: "2 days ago",
    category: "Software",
  },
  {
    id: "proj-4",
    name: "Learning Management Platform",
    client: "Priya Singh",
    status: "Completed",
    progress: 100,
    updated: "Mar 18, 2025",
    category: "Education",
  },
];

export const navigation = [
  { key: "overview", label: "Overview", icon: "layout", href: "/dashboard" },
  { key: "projects", label: "My Projects", icon: "folder", href: "/dashboard/projects" },
  { key: "analyzer", label: "Requirement Analyzer", icon: "sparkles", href: "/dashboard/analyzer" },
  { key: "proposals", label: "Proposals", icon: "file", href: "/dashboard/proposals" },
  { key: "planner", label: "Project Planner", icon: "calendar", href: "/dashboard/planner" },
  { key: "feedback", label: "Client Feedback", icon: "message", href: "/dashboard/feedback" },
] as const;
