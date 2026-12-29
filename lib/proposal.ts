import "server-only";

import { PROPOSAL_FIELDS, emptyProposal, type ProposalContent } from "./proposal-types";

export function cleanProposal(value: unknown): ProposalContent {
  const input = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const result = { ...emptyProposal };
  for (const [key] of PROPOSAL_FIELDS) {
    result[key] = typeof input[key] === "string" ? (input[key] as string).trim().slice(0, 8000) : "";
  }
  return result;
}

export function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
