"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function PhasePrompt({ disabled, generate }: { disabled: boolean; generate: () => Promise<string> }) {
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const run = async () => {
    setBusy(true);
    setMessage("");
    try {
      setPrompt(await generate());
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setMessage("Copied.");
    } catch {
      setMessage("Could not copy. Select the text and copy it.");
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Button variant="outline" disabled={disabled || busy} onClick={() => void run()}>{busy ? "Generating…" : "Generate AI prompt"}</Button>
        {prompt && <Button variant="outline" onClick={() => void copy()}>Copy</Button>}
      </div>
      {prompt && <textarea readOnly aria-label="AI coding prompt" rows={10} value={prompt} className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700" />}
      {message && <p role="status" className="text-sm text-slate-600">{message}</p>}
    </div>
  );
}
