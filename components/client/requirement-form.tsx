"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, CircleAlert, LoaderCircle, Send, Sparkles } from "lucide-react";

type ClientQuestion = { id: string; category: "unclear" | "missing"; prompt: string };
type FormData = { status: "open" | "submitted"; projectName: string; clientName: string; questions: ClientQuestion[] };

export function ClientRequirementForm({ token }: { token: string }) {
  const [form, setForm] = useState<FormData | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void fetch(`/api/client/requirements/${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (response) => {
        const result: unknown = await response.json();
        if (!response.ok) throw new Error("This client form link is invalid, expired, or revoked.");
        if (!result || typeof result !== "object" || !Array.isArray((result as FormData).questions)) {
          throw new Error("This client form could not be loaded.");
        }
        if (!active) return;
        const nextForm = result as FormData;
        setForm(nextForm);
        setSubmitted(nextForm.status === "submitted");
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "This client form could not be loaded.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form) return;
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(`/api/client/requirements/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: form.questions.map((question) => ({ questionId: question.id, answer: answers[question.id] ?? "" })) }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message = result && typeof result === "object" && "error" in result && typeof result.error === "string"
          ? result.error
          : "Clario couldn’t submit these answers. Please try again.";
        throw new Error(message);
      }
      setSubmitted(true);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Clario couldn’t submit these answers. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#111] px-4 py-8 text-[#f5f5f0] sm:px-6 sm:py-12">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-orange-500 text-[#111]"><Sparkles className="size-5" /></span>
          <div><p className="text-sm font-semibold">clario</p><p className="text-xs text-neutral-400">Plan better. Build smarter.</p></div>
        </div>

        <section className="rounded-2xl border border-[#333] bg-[#1c1c1c] p-5 shadow-xl sm:p-8">
          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-neutral-400"><LoaderCircle className="size-4 animate-spin" />Loading your questions…</div>
          ) : submitted ? (
            <div className="flex min-h-64 flex-col items-center justify-center text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400"><CheckCircle2 className="size-7" /></span>
              <h1 className="mt-5 text-xl font-semibold">Thanks, your answers are in</h1>
              <p className="mt-2 max-w-md text-sm leading-6 text-neutral-400">The project developer can now review your clarifications and update the requirements.</p>
            </div>
          ) : form ? (
            <>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-orange-400">Client clarification</p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight">A few questions about {form.projectName}</h1>
              <p className="mt-2 text-sm leading-6 text-neutral-400">Hi {form.clientName}, your answers will help the developer understand the project before planning the work.</p>

              <form onSubmit={(event) => void submit(event)} className="mt-7 space-y-5">
                {form.questions.map((question, index) => (
                  <label key={question.id} className="block rounded-xl border border-[#343434] bg-[#151515] p-4">
                    <span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                      <span className={`rounded-full px-2 py-1 ${question.category === "unclear" ? "bg-amber-500/10 text-amber-300" : "bg-rose-500/10 text-rose-300"}`}>
                        {question.category === "unclear" ? "Needs detail" : "Missing"}
                      </span>
                      <span>Question {index + 1}</span>
                    </span>
                    <span className="mt-3 block text-sm font-medium leading-6 text-neutral-100">{question.prompt}</span>
                    <textarea
                      required
                      maxLength={2_000}
                      value={answers[question.id] ?? ""}
                      onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))}
                      placeholder="Write your answer…"
                      rows={3}
                      className="mt-3 w-full resize-y rounded-lg border border-[#383838] bg-[#1c1c1c] p-3 text-sm leading-6 text-neutral-100 outline-none placeholder:text-neutral-500 focus:border-orange-500/60 focus:ring-2 focus:ring-orange-500/15"
                    />
                  </label>
                ))}

                {error && <p role="alert" className="flex items-start gap-2 rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-xs leading-5 text-rose-300"><CircleAlert className="mt-0.5 size-4 shrink-0" />{error}</p>}
                <div className="flex flex-col gap-3 border-t border-[#333] pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs leading-5 text-neutral-500">Your answers go only to the developer working on this project.</p>
                  <button type="submit" disabled={submitting} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 text-sm font-semibold text-[#111] transition hover:bg-orange-400 disabled:cursor-wait disabled:opacity-60">
                    {submitting ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
                    {submitting ? "Sending answers…" : "Send answers"}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex min-h-64 flex-col items-center justify-center text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-300"><CircleAlert className="size-7" /></span>
              <h1 className="mt-5 text-xl font-semibold">This link isn’t available</h1>
              <p className="mt-2 max-w-md text-sm leading-6 text-neutral-400">Ask the project developer for a new clarification link if you still need to share answers.</p>
            </div>
          )}
        </section>
        <p className="mt-5 text-center text-[10px] text-neutral-600">Clario client form · No account required</p>
      </div>
    </main>
  );
}
