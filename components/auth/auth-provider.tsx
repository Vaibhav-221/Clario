"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { useRouter } from "next/navigation";
import {
  authErrorMessage,
  completeGoogleRedirect,
  loginWithEmail,
  loginWithGoogle,
  logout,
  registerDeveloper,
  sendPasswordReset,
} from "@/lib/firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/firebase";
import { logAuthDiagnostic, logAuthDiagnosticError } from "@/lib/firebase/diagnostics";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  authActionPending: boolean;
  isAuthenticated: boolean;
  authError: string;
  clearAuthError: () => void;
  signUp: (displayName: string, email: string, password: string) => Promise<void>;
  signIn: (email: string, password: string, remember: boolean) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authActionPending, setAuthActionPending] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    async function initializeAuth() {
      logAuthDiagnostic("Auth state initialization started", { loading: true });
      try {
        const auth = getFirebaseAuth();
        try {
          await completeGoogleRedirect();
        } catch (error) {
          if (active) {
            logAuthDiagnosticError("Redirect result processing failed", error);
            setAuthError(authErrorMessage(error));
          }
        }

        if (!active) {
          return;
        }

        logAuthDiagnostic("Auth state observer subscribing");
        unsubscribe = onAuthStateChanged(
          auth,
          (authenticatedUser) => {
            if (active) {
              logAuthDiagnostic("Auth state observer fired", {
                userExists: authenticatedUser !== null,
              });
              setUser(authenticatedUser);
              setLoading(false);
            }
          },
          (error) => {
            if (active) {
              logAuthDiagnosticError("Auth state observer failed", error);
              setAuthError(authErrorMessage(error));
              setLoading(false);
            }
          },
        );
      } catch (error) {
        if (active) {
          logAuthDiagnosticError("Auth state initialization failed", error);
          setAuthError(authErrorMessage(error));
          setLoading(false);
        }
      }
    }

    void initializeAuth();
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const signUp = useCallback(
    async (displayName: string, email: string, password: string) => {
      setAuthError("");
      setAuthActionPending(true);
      try {
        await registerDeveloper(displayName, email, password);
      } finally {
        setAuthActionPending(false);
      }
    },
    [],
  );

  const signIn = useCallback(
    async (email: string, password: string, remember: boolean) => {
      setAuthError("");
      setAuthActionPending(true);
      try {
        await loginWithEmail(email, password, remember);
      } finally {
        setAuthActionPending(false);
      }
    },
    [],
  );

  const signInWithGoogle = useCallback(async () => {
    setAuthError("");
    setAuthActionPending(true);
    try {
      const authenticatedUser = await loginWithGoogle();
      setUser(authenticatedUser);
    } finally {
      setAuthActionPending(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError("");
    setAuthActionPending(true);
    try {
      await logout();
      setUser(null);
      router.replace("/");
      setAuthActionPending(false);
    } catch (error) {
      setAuthError(authErrorMessage(error));
      setAuthActionPending(false);
      throw error;
    }
  }, [router]);

  const resetPassword = useCallback(async (email: string) => {
    setAuthError("");
    await sendPasswordReset(email);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(""), []);
  const value = useMemo(
    () => ({
      user,
      loading,
      authActionPending,
      isAuthenticated: user !== null,
      authError,
      clearAuthError,
      signUp,
      signIn,
      signInWithGoogle,
      signOut: signOutUser,
      resetPassword,
    }),
    [
      user,
      loading,
      authActionPending,
      authError,
      clearAuthError,
      signUp,
      signIn,
      signInWithGoogle,
      signOutUser,
      resetPassword,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
