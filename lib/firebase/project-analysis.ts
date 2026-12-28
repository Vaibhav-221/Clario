import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { getFirebaseFirestore } from "./firebase";
import type { RequirementAnalysis } from "@/lib/gemini/types";
import type { ProjectAnalysisStatus } from "@/components/clario/types";

export interface SavedProjectAnalysis {
  sourceText: string;
  analysis: RequirementAnalysis;
  status: ProjectAnalysisStatus;
}

function analysisRef(projectId: string) {
  return doc(getFirebaseFirestore(), "projects", projectId, "analyses", "current");
}

export async function getProjectAnalysis(projectId: string): Promise<SavedProjectAnalysis | null> {
  const snapshot = await getDoc(analysisRef(projectId));
  if (!snapshot.exists()) return null;
  const data = snapshot.data();
  if (
    typeof data.sourceText !== "string" ||
    typeof data.analysis !== "object" || data.analysis === null ||
    (data.status !== "draft" && data.status !== "approved")
  ) {
    throw new Error("Saved analysis has an invalid format.");
  }
  return {
    sourceText: data.sourceText,
    analysis: data.analysis as RequirementAnalysis,
    status: data.status,
  };
}

export async function saveProjectAnalysis(
  uid: string,
  projectId: string,
  sourceText: string,
  analysis: RequirementAnalysis,
  status: ProjectAnalysisStatus,
): Promise<void> {
  const ref = analysisRef(projectId);
  const existing = await getDoc(ref);
  await setDoc(ref, {
    ownerUid: uid,
    projectId,
    sourceText,
    analysis,
    status,
    createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
    updatedAt: serverTimestamp(),
    approvedAt: status === "approved" ? serverTimestamp() : null,
  });
}
