export const PROPOSAL_FIELDS = [
  ["scope", "Deliverables and scope"],
  ["exclusions", "Exclusions"],
  ["phases", "Development phases"],
  ["timeline", "Estimated timeline"],
  ["cost", "Estimated cost"],
] as const;

export type ProposalContent = Record<(typeof PROPOSAL_FIELDS)[number][0], string>;
export type ProposalStatus = "draft" | "sent" | "approved" | "changes_requested";

export const emptyProposal: ProposalContent = { scope: "", exclusions: "", phases: "", timeline: "", cost: "" };
