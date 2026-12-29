"use client";

import { useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Plus,
  Search,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { navigation } from "./data";
import { pagePaths, type PageKey } from "./types";

const icons = {
  layout: LayoutDashboard,
  folder: FolderKanban,
  sparkles: Sparkles,
  file: FileText,
  calendar: CalendarDays,
  message: MessageSquareText,
};

interface AppShellProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  onCreateProject: () => void;
  onLogout: () => void;
  loggingOut: boolean;
  logoutError: string;
  user: User | null;
  children: React.ReactNode;
}

export function AppShell({
  searchValue,
  onSearchChange,
  onCreateProject,
  onLogout,
  loggingOut,
  logoutError,
  user,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!profileOpen) return;
    const closeOutside = (event: PointerEvent) => { if (event.target instanceof Node && !profileMenuRef.current?.contains(event.target)) setProfileOpen(false); };
    const closeEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setProfileOpen(false); };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => { document.removeEventListener("pointerdown", closeOutside); document.removeEventListener("keydown", closeEscape); };
  }, [profileOpen]);
  const activePage =
    navigation.find((item) => item.href === pathname)?.key ??
    (pathname.endsWith("/settings") ? "settings" : pathname.endsWith("/help") ? "help" : "overview");
  const activeLabel =
    navigation.find((item) => item.href === pathname)?.label ??
    (activePage === "settings" ? "Settings" : activePage === "help" ? "Help & Support" : "Overview");
  const displayName = user?.displayName?.trim() || user?.email?.split("@")[0] || "Developer";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="dashboard-theme min-h-screen bg-[#f8fafc]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] flex-col border-r border-slate-200 bg-white lg:flex">
        <Sidebar activePage={activePage} displayName={displayName} initials={initials} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-slate-950/70"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative flex h-full w-[min(290px,85vw)] flex-col border-r border-slate-200 bg-white shadow-xl">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute right-4 top-5 rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <X className="size-4" />
            </button>
            <Sidebar
              activePage={activePage}
              displayName={displayName}
              initials={initials}
              onNavigate={() => setMobileOpen(false)}
            />
          </aside>
        </div>
      )}

      <div className="min-h-screen lg:pl-[252px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-7 lg:px-9">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="size-5" />
            </button>
            <div className="hidden items-center gap-2 text-sm text-slate-400 sm:flex">
              <span>Workspace</span>
              <span aria-hidden="true">/</span>
            </div>
            <h1 className="truncate text-sm font-semibold text-slate-800 sm:text-[15px]">
              {activeLabel}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <label className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                aria-label="Search projects"
                type="search"
                placeholder="Search projects..."
                value={searchValue}
                onChange={(event) => onSearchChange(event.target.value)}
                className="h-9 w-44 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-[12px] text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white focus:ring-2 focus:ring-indigo-100 md:w-56"
              />
            </label>
            <Button
              onClick={onCreateProject}
              className="hidden h-9 gap-1.5 px-3 text-[11px] sm:inline-flex"
            >
              <Plus className="size-3.5" /> New project
            </Button>
            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                <Bell className="size-[18px]" />
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 top-12 z-40 w-[min(310px,calc(100vw-2rem))] rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-900">Notifications</p>
                  </div>
                  <p className="mt-3 border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">
                    You&apos;re all caught up.
                  </p>
                </div>
              )}
            </div>
            <div className="hidden h-8 w-px bg-slate-200 sm:block" />
            <div ref={profileMenuRef} className="relative">
              <button type="button" aria-label="Account menu" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)} className="flex cursor-pointer items-center gap-2 rounded-lg p-1.5 transition hover:bg-slate-50">
                <span className="flex size-8 items-center justify-center rounded-full bg-[#e9e7ff] text-[11px] font-semibold text-indigo-700">{initials}</span>
                <span className="hidden text-left sm:block">
                  <span className="block max-w-32 truncate text-xs font-medium text-slate-800">{displayName}</span>
                  <span className="block text-[10px] text-slate-500">Developer</span>
                </span>
                <ChevronDown className="hidden size-3.5 text-slate-400 sm:block" />
              </button>
              {profileOpen && <div className="absolute right-0 top-12 z-40 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                <div className="px-2.5 py-2">
                  <p className="truncate text-xs font-medium text-slate-800">{displayName}</p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">{user?.email}</p>
                </div>
                <div className="my-1 border-t border-slate-100" />
                <Link
                  href={pagePaths.settings}
                  onClick={() => setProfileOpen(false)}
                  className="block rounded-md px-2.5 py-2 text-xs text-slate-600 hover:bg-slate-50"
                >
                  Account settings
                </Link>
                <button
                  type="button"
                  onClick={() => { setProfileOpen(false); onLogout(); }}
                  disabled={loggingOut}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  <LogOut className="size-3.5" /> {loggingOut ? "Logging out…" : "Log out"}
                </button>
              </div>}
            </div>
          </div>
        </header>

        <main className={`mx-auto w-full max-w-[1500px] px-4 py-7 sm:px-7 sm:py-8 lg:px-9 lg:py-9 ${pathname === pagePaths.analyzer ? "xl:h-[calc(100dvh-72px)] xl:overflow-hidden xl:pb-0 xl:pt-7" : ""}`}>
          {logoutError && (
            <p role="alert" className="mb-5 rounded-lg border border-[#70401f] bg-[#2b2119] px-4 py-3 text-xs leading-5 text-[#ffb17e]">
              {logoutError}
            </p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}

function Sidebar({
  activePage,
  onNavigate,
  displayName,
  initials,
}: {
  activePage: PageKey;
  onNavigate?: () => void;
  displayName: string;
  initials: string;
}) {
  const profileLink = (
    <Link href={pagePaths.settings} onClick={onNavigate} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-3 transition hover:border-slate-200">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#e9e7ff] text-[11px] font-semibold text-indigo-700">{initials}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-medium text-slate-800">{displayName}</span>
        <span className="mt-0.5 block text-[10px] text-slate-500">Independent developer</span>
      </span>
      <ChevronDown className="size-3.5 text-slate-400" />
    </Link>
  );

  return (
    <>
      <div className="flex h-[72px] items-center gap-3 border-b border-slate-100 px-6">
        <div className="flex size-9 items-center justify-center rounded-[11px] bg-indigo-600 text-white shadow-sm shadow-indigo-200">
          <Sparkles className="size-[18px]" strokeWidth={2.2} />
        </div>
        <div>
          <p className="text-[17px] font-semibold tracking-[-0.04em] text-slate-900">clario</p>
          <p className="-mt-0.5 text-[10px] tracking-wide text-slate-500">Plan better. Build smarter.</p>
        </div>
      </div>

      <nav aria-label="Dashboard navigation" className="flex-1 px-3 py-6">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">Workspace</p>
        <div className="space-y-1">
          {navigation.map((item) => {
            const Icon = icons[item.icon];
            const active = activePage === item.key;
            return (
              <Link
                href={item.href}
                key={item.key}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] transition ${
                  active
                    ? "bg-indigo-50 font-medium text-indigo-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon className="size-[17px]" strokeWidth={active ? 2 : 1.8} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="px-3 pb-3">
        <div className="mb-2 space-y-1 border-t border-slate-100 pt-4">
          <Link href={pagePaths.settings} onClick={onNavigate} className="flex h-9 items-center gap-3 rounded-lg px-3 text-[13px] text-slate-600 transition hover:bg-slate-50 hover:text-slate-900">
            <Settings className="size-4" strokeWidth={1.8} /> Settings
          </Link>
          <Link href={pagePaths.help} onClick={onNavigate} className="flex h-9 items-center gap-3 rounded-lg px-3 text-[13px] text-slate-600 transition hover:bg-slate-50 hover:text-slate-900">
            <CircleHelp className="size-4" strokeWidth={1.8} /> Help &amp; Support
          </Link>
        </div>
        {profileLink}
      </div>
    </>
  );
}
