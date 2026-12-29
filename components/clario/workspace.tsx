"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { authErrorMessage } from "@/lib/firebase/auth";
import { useAuth } from "@/components/auth/auth-provider";
import { AppShell } from "./app-shell";
import { CreateProjectDialog } from "./create-project-dialog";
import { Button } from "@/components/ui/button";
import { createProject as createFirestoreProject, subscribeToProjects } from "@/lib/firebase/projects";
import { pagePaths, type NewProject, type PageKey, type Project } from "./types";

interface DashboardState {
  projects: Project[];
  projectsLoading: boolean;
  projectsError: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onCreateProject: () => void;
  onDeleteProject: (projectId: string) => Promise<void>;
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
  const uid = user?.uid;
  const [projectState, setProjectState] = useState<{
    uid: string;
    projects: Project[];
    loading: boolean;
    error: string;
  }>({ uid: "", projects: [], loading: false, error: "" });
  const projects = projectState.uid === uid ? projectState.projects : [];
  const projectsLoading = Boolean(uid) && (
    projectState.uid !== uid || projectState.loading
  );
  const projectsError = projectState.uid === uid ? projectState.error : "";
  const [searchValue, setSearchValue] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const navigate = (page: PageKey) => router.push(pagePaths[page]);
  useEffect(() => {
    if (!uid) return;
    return subscribeToProjects(
      uid,
      (nextProjects) => {
        setProjectState({ uid, projects: nextProjects, loading: false, error: "" });
      },
      () => {
        setProjectState({
          uid,
          projects: [],
          loading: false,
          error: "Could not load your projects. Check your Firestore rules and try again.",
        });
      },
    );
  }, [uid]);

  const deleteProject = async (projectId: string) => {
    if (!user) throw new Error("Sign in again before deleting a project.");
    const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${await user.getIdToken()}` },
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not delete this project.");
  };

  const createProject = async (newProject: NewProject) => {
    if (!user) throw new Error("Sign in again before creating a project.");
    await createFirestoreProject(user.uid, newProject);
    setSearchValue("");
    setCreateOpen(false);
    router.push(pagePaths.projects);
  };
  const logoutFromWorkspace = async () => {
    setLogoutConfirmOpen(false);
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
        projectsLoading,
        projectsError,
        searchValue,
        onSearchChange: setSearchValue,
        onCreateProject: () => setCreateOpen(true),
        onDeleteProject: deleteProject,
        onNavigate: navigate,
      }}
    >
      <AppShell
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        onCreateProject={() => setCreateOpen(true)}
        onLogout={() => { setLogoutError(""); setLogoutConfirmOpen(true); }}
        loggingOut={loggingOut}
        logoutError={logoutError}
        user={user}
      >
        {projectsError && (
          <p role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {projectsError}
          </p>
        )}
        {children}
      </AppShell>
      <Dialog.Root open={logoutConfirmOpen} onOpenChange={setLogoutConfirmOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/45 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity" />
          <Dialog.Viewport className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
            <Dialog.Popup className="w-[min(360px,calc(100vw-2rem))] h-auto min-h-0 shrink-0 self-center rounded-2xl border border-orange-500/60 bg-[#1b1b1b] p-5 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.7)] outline-none">
              <Dialog.Title className="text-base font-semibold text-white">Sign out?</Dialog.Title>
              <Dialog.Description className="mt-1.5 text-sm leading-5 text-[#a7a7a7]">You’ll need to sign in again to access your account.</Dialog.Description>
              <div className="mt-5 flex gap-2">
                <Button variant="outline" disabled={loggingOut} onClick={() => setLogoutConfirmOpen(false)} className="h-9 flex-1 border-[#3a3a3a] bg-[#282828] text-[#e5e5e5] hover:bg-[#333] hover:text-white">Cancel</Button>
                <Button disabled={loggingOut} onClick={() => void logoutFromWorkspace()} className="h-9 flex-1 bg-orange-500 text-[#171717] hover:bg-orange-400">{loggingOut ? "Signing out…" : "Sign out"}</Button>
              </div>
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      </Dialog.Root>
      <CreateProjectDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreate={createProject}
      />
    </DashboardContext.Provider>
  );
}
