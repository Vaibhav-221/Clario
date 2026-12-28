import type { ReactNode } from "react";
import { AuthGuard } from "@/components/auth/auth-guard";
import { ClarioWorkspace } from "@/components/clario/workspace";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <ClarioWorkspace>{children}</ClarioWorkspace>
    </AuthGuard>
  );
}
