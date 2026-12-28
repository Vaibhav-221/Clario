import type { ReactNode } from "react";
import { DemoAuthGuard } from "@/components/auth/demo-auth-guard";
import { ClarioWorkspace } from "@/components/clario/workspace";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <DemoAuthGuard>
      <ClarioWorkspace>{children}</ClarioWorkspace>
    </DemoAuthGuard>
  );
}
