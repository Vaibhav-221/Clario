"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

type AuthMode = "login" | "signup";

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [remember, setRemember] = useState(false);
  const isSignup = mode === "signup";

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const password = String(form.get("password") ?? "");

    if (isSignup) {
      if (password !== String(form.get("confirm-password") ?? "")) {
        setError("Those passwords don’t match. Please check and try again.");
        return;
      }
    } else if (email !== "demo@clario.app" || password !== "clario-demo") {
      setError("Use the demo email and password shown below to continue.");
      return;
    }

    setError("");
    sessionStorage.setItem("clario-demo-session", "active");
    router.replace("/dashboard");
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
            {isSignup ? "START WITH CLARITY" : "YOUR WORKSPACE AWAITS"}
          </p>
          <h1 className="mt-2 text-[30px] font-medium tracking-[-0.055em] text-[#F5F5F0]">
            {isSignup ? "Create your account." : "Welcome back."}
          </h1>
          <p className="mt-2 text-[13px] leading-6 text-[#a3a3a3]">
            {isSignup
              ? "Set up your developer workspace and start planning."
              : "Sign in to continue building with clarity."}
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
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
                  onClick={() => setNotice("Password recovery isn’t connected in this demo.")}
                  className="text-[11px] text-[#c1c1bb] transition hover:text-[#F97316]"
                >
                  Forgot password?
                </button>
              </div>
            )}

            {error && <p role="alert" className="text-xs text-[#ff9c69]">{error}</p>}
            {notice && <p role="status" className="text-xs text-[#a3a3a3]">{notice}</p>}
            <Button
              type="submit"
              className="h-11 w-full justify-center gap-2 rounded-lg bg-[#F97316] text-[12px] font-semibold text-[#111111] hover:bg-[#fb8738]"
            >
              {isSignup ? "Create account" : "Sign in"}
              <ArrowRight className="size-4" />
            </Button>
          </form>

          {!isSignup && (
            <div className="mt-5 rounded-lg border border-[#3a342e] bg-[#211e1b] px-3.5 py-3">
              <p className="text-[10px] font-medium text-[#ddd9d3]">Demo access</p>
              <p className="mt-1 text-[10px] leading-4 text-[#a3a3a3]">
                Email <code className="text-[#F5F5F0]">demo@clario.app</code>
                <span className="px-1.5 text-[#666]">·</span>
                Password <code className="text-[#F5F5F0]">clario-demo</code>
              </p>
              <p className="mt-1 text-[9px] leading-4 text-[#777770]">
                Frontend-only demo. No password is stored or sent to a server.
              </p>
            </div>
          )}

          <p className="mt-6 text-center text-[11px] text-[#999993]">
            {isSignup ? "Already have an account?" : "New to Clario?"}{" "}
            <Link
              href={isSignup ? "/login" : "/signup"}
              className="font-medium text-[#F97316] transition hover:text-[#ff9c5b]"
            >
              {isSignup ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </section>
        <p className="mt-5 text-center text-[9px] leading-4 text-[#6e6e68]">
          Demo access creates a temporary browser session only. This is not
          real authentication.
        </p>
      </div>
    </main>
  );
}
