import type { ReactNode } from "react";
import { AuthRouteGuard } from "@/components/auth/auth-route-guard";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-layout">
      <AuthRouteGuard>{children}</AuthRouteGuard>
    </div>
  );
}
