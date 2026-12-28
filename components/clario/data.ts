export const navigation = [
  { key: "overview", label: "Overview", icon: "layout", href: "/dashboard" },
  { key: "projects", label: "My Projects", icon: "folder", href: "/dashboard/projects" },
  { key: "analyzer", label: "Requirement Analyzer", icon: "sparkles", href: "/dashboard/analyzer" },
  { key: "proposals", label: "Proposals", icon: "file", href: "/dashboard/proposals" },
  { key: "planner", label: "Project Planner", icon: "calendar", href: "/dashboard/planner" },
  { key: "feedback", label: "Client Feedback", icon: "message", href: "/dashboard/feedback" },
] as const;
