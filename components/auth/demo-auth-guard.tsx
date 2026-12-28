"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("pageshow", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("pageshow", onStoreChange);
  };
}

function getDemoSession() {
  return sessionStorage.getItem("clario-demo-session") === "active";
}

export function DemoAuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const verified = useSyncExternalStore(subscribe, getDemoSession, () => false);

  useEffect(() => {
    if (!verified) {
      router.replace("/login");
    }
  }, [router, verified]);

  return (
    <>
      <div aria-hidden={!verified}>{children}</div>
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
