"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./auth-provider";
import { logAuthDiagnostic } from "@/lib/firebase/diagnostics";

export function AuthRouteGuard({ children }: { children: ReactNode }) {
  const { user, loading, authActionPending } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !authActionPending) {
      logAuthDiagnostic("Login route redirect decision", {
        userExists: user !== null,
        redirectToDashboard: user !== null,
      });
      if (user) {
        router.replace("/dashboard");
      }
    }
  }, [authActionPending, loading, router, user]);

  const waiting = loading || authActionPending || Boolean(user);

  return (
    <>
      <div aria-hidden={waiting} inert={waiting}>{children}</div>
      {waiting && (
        <div
          role="status"
          aria-busy="true"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#111111] text-sm text-[#a3a3a3]"
        >
          Checking your session…
        </div>
      )}
    </>
  );
}
