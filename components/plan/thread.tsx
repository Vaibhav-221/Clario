"use client";

import { useState } from "react";
import type { Comment } from "@/lib/plan-types";

export function Thread({ comments, onSend }: { comments: Comment[]; onSend: (text: string) => Promise<void> }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const send = async () => {
    setBusy(true);
    setError("");
    try {
      await onSend(text);
      setText("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 space-y-2 text-sm">
      {comments.map((c) => (
        <p key={c.id} className="whitespace-pre-wrap break-words">
          <strong>{c.from === "client" ? "Client" : "Developer"}:</strong> {c.text}
        </p>
      ))}
      <div className="flex gap-2">
        <input aria-label="Comment" value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} placeholder="Write a comment" className="min-w-0 flex-1 rounded-lg border border-slate-400/40 bg-transparent px-3 py-2" />
        <button type="button" disabled={busy || !text.trim()} onClick={() => void send()} className="rounded-lg border border-slate-400/40 px-3 disabled:opacity-50">Send</button>
      </div>
      {error && <p role="alert" className="text-rose-500">{error}</p>}
    </div>
  );
}
