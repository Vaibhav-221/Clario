"use client";

import {
  AnalyzerPage,
  FeedbackPage,
  HelpPage,
  PlannerPage,
  ProjectsPage,
  SettingsPage,
} from "./secondary-pages";
import { useAuth } from "@/components/auth/auth-provider";
import { Overview } from "./overview";
import { useDashboardState } from "./workspace";
import { ProposalWorkspace } from "./proposal-workspace";

export function DashboardOverviewPage() {
  const { projects, projectsLoading, onCreateProject, onNavigate } = useDashboardState();
  const { user } = useAuth();
  const developerName = user?.displayName?.trim() || user?.email?.split("@")[0] || "there";
  return (
    <Overview
      projects={projects}
      projectsLoading={projectsLoading}
      developerName={developerName}
      onCreateProject={onCreateProject}
      onNavigate={onNavigate}
    />
  );
}

export function DashboardProjectsPage() {
  const { projects, projectsLoading, searchValue, onSearchChange, onCreateProject, onDeleteProject } =
    useDashboardState();
  return (
    <ProjectsPage
      projects={projects}
      projectsLoading={projectsLoading}
      searchValue={searchValue}
      onSearchChange={onSearchChange}
      onCreateProject={onCreateProject}
      onDeleteProject={onDeleteProject}
    />
  );
}

export function DashboardAnalyzerPage() {
  const { projects, onCreateProject } = useDashboardState();
  return <AnalyzerPage projects={projects} onCreateProject={onCreateProject} />;
}

export function DashboardProposalsPage() {
  const { projects, onCreateProject } = useDashboardState();
  return <ProposalWorkspace projects={projects} onCreateProject={onCreateProject} />;
}

export function DashboardPlannerPage() {
  return <PlannerPage />;
}

export function DashboardFeedbackPage() {
  return <FeedbackPage />;
}

export function DashboardSettingsPage() {
  return <SettingsPage />;
}

export function DashboardHelpPage() {
  const { onNavigate } = useDashboardState();
  return <HelpPage onNavigate={onNavigate} />;
}
