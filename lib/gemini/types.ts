export interface RequirementAnalysis {
  summary: string;
  confirmed: Array<{ requirement: string; evidence: string }>;
  unclear: Array<{ topic: string; evidence: string; question: string }>;
  missing: Array<{ topic: string; why: string; question: string }>;
}
