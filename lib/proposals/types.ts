export type ProposalStatus = "draft" | "shared" | "changes_requested" | "approved";

export interface ProposalDraft {
  title: string;
  summary: string;
  scope: string;
  deliverables: string[];
  timeline: string;
  estimatedCost: string;
  assumptions: string;
}

export interface SavedProposal extends ProposalDraft {
  id: string;
  projectId: string;
  version: number;
  status: ProposalStatus;
  feedback: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  publishedAt: string | null;
  decidedAt: string | null;
}

export interface ClientClarificationAnswer {
  questionId: string;
  category: string;
  prompt: string;
  answer: string;
}

export interface ClientClarificationResponse {
  id: string;
  answers: ClientClarificationAnswer[];
  submittedAt: string | null;
}
