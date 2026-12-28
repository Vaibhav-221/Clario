"use client";

import {
  AnalyzerPage,
  FeedbackPage,
  HelpPage,
  PlannerPage,
  ProjectsPage,
  ProposalsPage,
  SettingsPage,
} from "./secondary-pages";
import { Overview } from "./overview";
import { useDashboardState } from "./workspace";

export function DashboardOverviewPage() {
  const { projects, createdCount, onCreateProject, onNavigate } =
    useDashboardState();
  return (
    <Overview
      projects={projects}
      createdCount={createdCount}
      onCreateProject={onCreateProject}
      onNavigate={onNavigate}
    />
  );
}

export function DashboardProjectsPage() {
  const { projects, searchValue, onSearchChange, onCreateProject } =
    useDashboardState();
  return (
    <ProjectsPage
      projects={projects}
      searchValue={searchValue}
      onSearchChange={onSearchChange}
      onCreateProject={onCreateProject}
    />
  );
}

export function DashboardAnalyzerPage() {
  return <AnalyzerPage />;
}

export function DashboardProposalsPage() {
  return <ProposalsPage />;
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
