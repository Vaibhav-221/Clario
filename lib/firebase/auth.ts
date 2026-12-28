import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  getRedirectResult,
  type Auth,
  type UserCredential,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { ensureUserProfile } from "./firestore";
import { getFirebaseAuth } from "./firebase";
import { logAuthDiagnostic, logAuthDiagnosticError } from "./diagnostics";

let googleRedirectResultPromise: Promise<void> | undefined;

async function signOutAfterProfileFailure(auth: Auth, error: unknown): Promise<never> {
  try {
    await signOut(auth);
  } catch (signOutError) {
    throw new Error("auth/profile-cleanup-failed", { cause: signOutError });
  }

  throw error;
}

export async function registerDeveloper(
  displayName: string,
  email: string,
  password: string,
): Promise<User> {
  const auth = getFirebaseAuth();
  const credential = await createUserWithEmailAndPassword(auth, email, password);

  try {
    await updateProfile(credential.user, { displayName });
    await ensureUserProfile(credential.user);
    return credential.user;
  } catch (error) {
    throw await signOutAfterProfileFailure(auth, new Error("auth/profile-save-failed", { cause: error }));
  }
}

export async function loginWithEmail(
  email: string,
  password: string,
  remember: boolean,
): Promise<User> {
  const auth = getFirebaseAuth();
  await setPersistence(
    auth,
    remember ? browserLocalPersistence : browserSessionPersistence,
  );
  const credential = await signInWithEmailAndPassword(auth, email, password);
  try {
    await ensureUserProfile(credential.user);
  } catch (error) {
    await signOutAfterProfileFailure(auth, error);
  }
  return credential.user;
}

export async function loginWithGoogle(): Promise<User> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  logAuthDiagnostic("Google sign-in initiated", { method: "popup" });
  try {
    const credential = await signInWithPopup(auth, provider);
    try {
      await ensureUserProfile(credential.user);
    } catch (error) {
      await signOutAfterProfileFailure(auth, error);
    }
    return credential.user;
  } catch (error) {
    logAuthDiagnosticError("Google popup sign-in failed", error);
    throw error;
  }
}

export function completeGoogleRedirect(): Promise<void> {
  if (!googleRedirectResultPromise) {
    googleRedirectResultPromise = processGoogleRedirectResult();
  }
  return googleRedirectResultPromise;
}

async function processGoogleRedirectResult(): Promise<void> {
  logAuthDiagnostic("Google redirect result check started");
  let result: UserCredential | null;
  try {
    result = await getRedirectResult(getFirebaseAuth());
  } catch (error) {
    logAuthDiagnosticError("Google redirect result failed", error);
    throw error;
  }

  logAuthDiagnostic(
    result ? "Google redirect result received" : "Google redirect result is null",
    { userExists: Boolean(result?.user) },
  );

  if (result) {
    try {
      await ensureUserProfile(result.user);
    } catch (error) {
      await signOutAfterProfileFailure(getFirebaseAuth(), error);
    }
  }
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(getFirebaseAuth(), email);
}

export async function logout(): Promise<void> {
  await signOut(getFirebaseAuth());
}

export function authErrorMessage(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : error instanceof Error
        ? error.message
        : "";

  switch (code) {
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in instead.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/weak-password":
      return "Choose a password with at least 8 characters.";
    case "auth/invalid-credential":
      return "The email or password is incorrect. Check your details and try again.";
    case "auth/user-disabled":
      return "This account has been disabled. Contact support for help.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/popup-closed-by-user":
      return "The Google sign-in window was closed before sign-in finished.";
    case "auth/cancelled-popup-request":
      return "Another Google sign-in window is already open. Finish it or try again.";
    case "auth/popup-blocked":
      return "Your browser blocked the Google sign-in window. Allow popups and try again.";
    case "auth/account-exists-with-different-credential":
      return "An account already uses this email with another sign-in method. Sign in with that method first.";
    case "auth/network-request-failed":
    case "firestore/unavailable":
    case "unavailable":
      return "A network error interrupted this request. Check your connection and try again.";
    case "auth/operation-not-allowed":
      return "This sign-in method is not enabled in Firebase Console.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized for sign-in in Firebase Console.";
    case "auth/profile-save-failed":
      return "Your account was created, but its profile could not be saved. Check Firestore setup and try signing in again.";
    case "auth/profile-cleanup-failed":
      return "Profile setup failed and sign-in could not be safely completed. Refresh the page and try again.";
    default:
      if (code.startsWith("Firebase is not configured.")) {
        return code;
      }
      if (code.includes("permission-denied") || code.includes("Missing or insufficient permissions")) {
        return "Clario could not save your profile. Check the Firestore security rules and try again.";
      }
      return "We couldn’t complete that request. Please try again.";
  }
}
