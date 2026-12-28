"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { authErrorMessage } from "@/lib/firebase/auth";
import { logAuthDiagnostic, logAuthDiagnosticError } from "@/lib/firebase/diagnostics";
import { useAuth } from "./auth-provider";

type AuthMode = "login" | "signup";
type RequestState = "email" | "google" | "reset" | null;

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const { authError, clearAuthError, resetPassword, signIn, signInWithGoogle, signUp } =
    useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [remember, setRemember] = useState(false);
  const [request, setRequest] = useState<RequestState>(null);
  const [resetMode, setResetMode] = useState(false);
  const isSignup = mode === "signup";
  const busy = request !== null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    const displayName = String(formData.get("name") ?? "").trim();

    setError("");
    setNotice("");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }

    if (isSignup) {
      if (!displayName) {
        setError("Enter your full name.");
        return;
      }
      if (password.length < 8) {
        setError("Choose a password with at least 8 characters.");
        return;
      }
      if (password !== String(formData.get("confirm-password") ?? "")) {
        setError("Those passwords don’t match. Please check and try again.");
        return;
      }
    }

    setRequest("email");
    clearAuthError();
    try {
      if (isSignup) {
        await signUp(displayName, email, password);
      } else {
        await signIn(email, password, remember);
      }
      router.replace("/dashboard");
    } catch (submitError) {
      setError(authErrorMessage(submitError));
    } finally {
      setRequest(null);
    }
  };

  const handleGoogleSignIn = async () => {
    logAuthDiagnostic("Google sign-in button pressed");
    setError("");
    setNotice("");
    setRequest("google");
    clearAuthError();
    try {
      await signInWithGoogle();
      router.replace("/dashboard");
    } catch (googleError) {
      logAuthDiagnosticError("Google sign-in request failed", googleError);
      setError(authErrorMessage(googleError));
    } finally {
      setRequest(null);
    }
  };

  const handlePasswordReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("reset-email") ?? "").trim().toLowerCase();
    setError("");
    setNotice("");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }

    setRequest("reset");
    clearAuthError();
    try {
      await resetPassword(email);
      setNotice("If an account exists for that email, a password reset link is on its way.");
    } catch (resetError) {
      const message = authErrorMessage(resetError);
      setError(
        message === "We couldn’t complete that request. Please try again."
          ? "We couldn’t send a reset email right now. Please try again."
          : message,
      );
    } finally {
      setRequest(null);
    }
  };

  return (
    <main className="auth-theme relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12">
      <div aria-hidden="true" className="auth-orb auth-orb-one" />
      <div aria-hidden="true" className="auth-orb auth-orb-two" />
      <div className="relative z-10 w-full max-w-[420px]">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-[11px] text-[#a3a3a3] transition hover:text-[#F5F5F0]"
        >
          <ArrowLeft className="size-3.5" /> Back to Clario
        </Link>
        <section className="rounded-2xl border border-white/[0.1] bg-[#1c1c1c]/95 p-6 shadow-[0_24px_100px_-42px_rgba(0,0,0,0.9)] sm:p-9">
          <div className="mb-7 flex size-11 items-center justify-center rounded-xl border border-[#70401f] bg-[#2b2119] text-[#F97316]">
            {isSignup ? <Sparkles className="size-5" /> : <LockKeyhole className="size-5" />}
          </div>
          <p className="text-[9px] font-medium tracking-[0.18em] text-[#F97316]">
            {resetMode
              ? "ACCOUNT RECOVERY"
              : isSignup
                ? "START WITH CLARITY"
                : "YOUR WORKSPACE AWAITS"}
          </p>
          <h1 className="mt-2 text-[30px] font-medium tracking-[-0.055em] text-[#F5F5F0]">
            {resetMode
              ? "Reset your password."
              : isSignup
                ? "Create your account."
                : "Welcome back."}
          </h1>
          <p className="mt-2 text-[13px] leading-6 text-[#a3a3a3]">
            {resetMode
              ? "Enter the email address linked to your developer account."
              : isSignup
                ? "Set up your developer workspace and start planning."
                : "Sign in to continue building with clarity."}
          </p>

          {authError && (
            <p role="alert" className="mt-5 rounded-lg border border-[#70401f] bg-[#2b2119] px-3 py-2.5 text-xs leading-5 text-[#ffb17e]">
              {authError}
            </p>
          )}

          {resetMode ? (
            <form onSubmit={handlePasswordReset} noValidate className="mt-7 space-y-4">
              <fieldset disabled={busy} className="space-y-4 disabled:opacity-70">
                <label className="auth-label">
                  Email address
                  <input
                    autoComplete="email"
                    name="reset-email"
                    type="email"
                    required
                    placeholder="you@example.com"
                    className="auth-input"
                  />
                </label>
                {error && <p role="alert" className="text-xs text-[#ff9c69]">{error}</p>}
                {notice && <p role="status" className="text-xs leading-5 text-[#a3a3a3]">{notice}</p>}
                <Button
                  type="submit"
                  disabled={busy}
                  className="h-11 w-full justify-center gap-2 rounded-lg bg-[#F97316] text-[12px] font-semibold text-[#111111] hover:bg-[#fb8738]"
                >
                  {request === "reset" ? <LoaderCircle className="size-4 animate-spin" /> : <Mail className="size-4" />}
                  {request === "reset" ? "Sending reset link…" : "Send reset link"}
                </Button>
              </fieldset>
              <button
                type="button"
                onClick={() => {
                  setResetMode(false);
                  setError("");
                  setNotice("");
                }}
                className="w-full text-center text-[11px] text-[#c1c1bb] transition hover:text-[#F97316]"
              >
                Back to sign in
              </button>
            </form>
          ) : (
            <>
              <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
                <fieldset disabled={busy} className="space-y-4 disabled:opacity-70">
                  {isSignup && (
                    <label className="auth-label">
                      Full name
                      <input
                        autoComplete="name"
                        name="name"
                        required
                        maxLength={80}
                        placeholder="Your name"
                        className="auth-input"
                      />
                    </label>
                  )}
                  <label className="auth-label">
                    Email address
                    <input
                      autoComplete="email"
                      name="email"
                      type="email"
                      required
                      placeholder="you@example.com"
                      className="auth-input"
                    />
                  </label>
                  <label className="auth-label">
                    Password
                    <span className="relative mt-1.5 block">
                      <input
                        autoComplete={isSignup ? "new-password" : "current-password"}
                        name="password"
                        type={showPassword ? "text" : "password"}
                        minLength={8}
                        required
                        placeholder={isSignup ? "At least 8 characters" : "Enter your password"}
                        className="auth-input pr-11"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword((value) => !value)}
                        className="absolute inset-y-0 right-3 flex items-center text-[#8d8d87] transition hover:text-[#F5F5F0]"
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </span>
                  </label>
                  {isSignup && (
                    <label className="auth-label">
                      Confirm password
                      <span className="relative mt-1.5 block">
                        <input
                          autoComplete="new-password"
                          name="confirm-password"
                          type={showConfirmPassword ? "text" : "password"}
                          minLength={8}
                          required
                          placeholder="Re-enter your password"
                          className="auth-input pr-11"
                        />
                        <button
                          type="button"
                          aria-label={showConfirmPassword ? "Hide confirmation" : "Show confirmation"}
                          aria-pressed={showConfirmPassword}
                          onClick={() => setShowConfirmPassword((value) => !value)}
                          className="absolute inset-y-0 right-3 flex items-center text-[#8d8d87] transition hover:text-[#F5F5F0]"
                        >
                          {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                      </span>
                    </label>
                  )}

                  {!isSignup && (
                    <div className="flex items-center justify-between pt-0.5">
                      <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[#a3a3a3]">
                        <input
                          type="checkbox"
                          checked={remember}
                          onChange={(event) => setRemember(event.target.checked)}
                          className="size-3.5 accent-[#F97316]"
                        />
                        Remember me
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setResetMode(true);
                          setError("");
                          setNotice("");
                        }}
                        className="text-[11px] text-[#c1c1bb] transition hover:text-[#F97316]"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}

                  {error && <p role="alert" className="text-xs leading-5 text-[#ff9c69]">{error}</p>}
                  {notice && <p role="status" className="text-xs leading-5 text-[#a3a3a3]">{notice}</p>}
                  <Button
                    type="submit"
                    disabled={busy}
                    className="h-11 w-full justify-center gap-2 rounded-lg bg-[#F97316] text-[12px] font-semibold text-[#111111] hover:bg-[#fb8738]"
                  >
                    {request === "email" ? <LoaderCircle className="size-4 animate-spin" /> : null}
                    {request === "email"
                      ? isSignup ? "Creating account…" : "Signing in…"
                      : isSignup ? "Create account" : "Sign in"}
                    {request === null && <ArrowRight className="size-4" />}
                  </Button>
                </fieldset>
              </form>

              <div className="my-5 flex items-center gap-3">
                <span className="h-px flex-1 bg-white/10" />
                <span className="text-[10px] text-[#777770]">OR CONTINUE WITH</span>
                <span className="h-px flex-1 bg-white/10" />
              </div>

              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={handleGoogleSignIn}
                className="h-11 w-full justify-center gap-2 rounded-lg border-[#3a3a37] bg-[#151515] text-[12px] text-[#f5f5f0] hover:bg-[#242424]"
              >
                {request === "google" ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <GoogleMark />
                )}
                {request === "google" ? "Connecting to Google…" : "Continue with Google"}
              </Button>

              <p className="mt-6 text-center text-[11px] text-[#999993]">
                {isSignup ? "Already have an account?" : "New to Clario?"}{" "}
                <Link
                  href={isSignup ? "/login" : "/signup"}
                  className="font-medium text-[#F97316] transition hover:text-[#ff9c5b]"
                >
                  {isSignup ? "Sign in" : "Create an account"}
                </Link>
              </p>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-4">
      <path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.1v5h6.6c3.9-3.6 6.1-8.8 6.1-14.8Z" />
      <path fill="#4CAF50" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.2A20 20 0 0 0 24 44Z" />
      <path fill="#F44336" d="M12.6 27.8a12 12 0 0 1 0-7.6V15H5.8a20 20 0 0 0 0 18Z" />
      <path fill="#2196F3" d="M24 11.8c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.8 15l6.8 5.2c1.6-4.8 6.1-8.4 11.4-8.4Z" />
    </svg>
  );
}
