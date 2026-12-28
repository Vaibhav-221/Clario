"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./auth-provider";
import { logAuthDiagnostic } from "@/lib/firebase/diagnostics";

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user, loading, authActionPending } = useAuth();
  const verified = !loading && !authActionPending && user !== null;

  useEffect(() => {
    if (!loading && !authActionPending) {
      logAuthDiagnostic("Dashboard route redirect decision", {
        userExists: user !== null,
        redirectToLogin: user === null,
      });
      if (!user) {
        router.replace("/login");
      }
    }
  }, [authActionPending, loading, router, user]);

  return (
    <>
      <div aria-hidden={!verified} inert={!verified}>{children}</div>
      {!verified && (
        <div
          role="status"
          aria-busy="true"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#111111] text-sm text-[#a3a3a3]"
        >
          Opening your workspace…
        </div>
      )}
    </>
  );
}
