"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { authErrorMessage } from "@/lib/firebase/auth";
import { useAuth } from "@/components/auth/auth-provider";
import { AppShell } from "./app-shell";
import { CreateProjectDialog } from "./create-project-dialog";
import { initialProjects } from "./data";
import { pagePaths, type NewProject, type PageKey, type Project } from "./types";

interface DashboardState {
  projects: Project[];
  createdCount: number;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onCreateProject: () => void;
  onNavigate: (page: PageKey) => void;
}

const DashboardContext = createContext<DashboardState | null>(null);

export function useDashboardState() {
  const state = useContext(DashboardContext);
  if (!state) {
    throw new Error("useDashboardState must be used inside ClarioWorkspace.");
  }
  return state;
}

export function ClarioWorkspace({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [projects, setProjects] = useState(initialProjects);
  const [searchValue, setSearchValue] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const createdCount = projects.length - initialProjects.length;

  const navigate = (page: PageKey) => router.push(pagePaths[page]);
  const createProject = (newProject: NewProject) => {
    const project: Project = {
      ...newProject,
      id: `project-${Date.now()}`,
      status: "Planning",
      progress: 0,
      updated: "Just now",
    };
    setProjects((current) => [project, ...current]);
    setSearchValue("");
    setCreateOpen(false);
    router.push(pagePaths.projects);
  };
  const logoutFromWorkspace = async () => {
    setLogoutError("");
    setLoggingOut(true);
    try {
      await signOut();
    } catch (error) {
      setLogoutError(authErrorMessage(error));
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <DashboardContext.Provider
      value={{
        projects,
        createdCount,
        searchValue,
        onSearchChange: setSearchValue,
        onCreateProject: () => setCreateOpen(true),
        onNavigate: navigate,
      }}
    >
      <AppShell
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        onCreateProject={() => setCreateOpen(true)}
        onLogout={logoutFromWorkspace}
        loggingOut={loggingOut}
        logoutError={logoutError}
        user={user}
      >
        {children}
      </AppShell>
      <CreateProjectDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreate={createProject}
      />
    </DashboardContext.Provider>
  );
}
