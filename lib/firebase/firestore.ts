import type { User } from "firebase/auth";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { getFirebaseFirestore } from "./firebase";
import { logAuthDiagnostic, logAuthDiagnosticError } from "./diagnostics";

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  provider: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export async function ensureUserProfile(user: User): Promise<void> {
  logAuthDiagnostic("User profile lookup started", { path: "users/{uid}" });
  const profileRef = doc(getFirebaseFirestore(), "users", user.uid);
  let profileSnapshot;
  try {
    profileSnapshot = await getDoc(profileRef);
  } catch (error) {
    logAuthDiagnosticError("User profile lookup failed", error);
    throw error;
  }

  if (profileSnapshot.exists()) {
    logAuthDiagnostic("User profile already exists");
    return;
  }

  const profile: Omit<UserProfile, "createdAt" | "updatedAt"> & {
    createdAt: ReturnType<typeof serverTimestamp>;
    updatedAt: ReturnType<typeof serverTimestamp>;
  } = {
    uid: user.uid,
    displayName: user.displayName?.trim() || user.email?.split("@")[0] || "Developer",
    email: user.email ?? "",
    photoURL: user.photoURL,
    provider: user.providerData[0]?.providerId ?? "password",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  logAuthDiagnostic("User profile creation started", { path: "users/{uid}" });
  try {
    await setDoc(profileRef, profile, { merge: true });
    logAuthDiagnostic("User profile creation completed", { path: "users/{uid}" });
  } catch (error) {
    logAuthDiagnosticError("User profile creation failed", error);
    throw error;
  }
}
