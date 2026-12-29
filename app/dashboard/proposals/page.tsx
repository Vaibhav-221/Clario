import { Suspense } from "react";
import { ProposalEditor } from "@/components/proposals/proposal-editor";

export default function ProposalsPage() {
  return (
    <Suspense>
      <ProposalEditor />
    </Suspense>
  );
}
