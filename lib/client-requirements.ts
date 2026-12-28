import "server-only";

import { createHash, randomBytes } from "node:crypto";

export const CLIENT_LINK_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const MAX_CLIENT_QUESTIONS = 40;
export const MAX_CLIENT_ANSWER_LENGTH = 2_000;

export type ClientQuestion = {
  id: string;
  category: "unclear" | "missing";
  prompt: string;
};

export function createClientToken() {
  return randomBytes(32).toString("base64url");
}

export function hashClientToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function isClientToken(token: string) {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

export function collectClientQuestions(value: unknown): ClientQuestion[] {
  if (!value || typeof value !== "object") return [];
  const analysis = value as Record<string, unknown>;
  const questions: ClientQuestion[] = [];
  for (const category of ["unclear", "missing"] as const) {
    const items = analysis[category];
    if (!Array.isArray(items)) continue;
    items.forEach((item, index) => {
      if (!item || typeof item !== "object") return;
      const prompt = (item as Record<string, unknown>).question;
      if (typeof prompt !== "string" || !prompt.trim()) return;
      questions.push({
        id: `${category}-${index}`,
        category,
        prompt: prompt.trim().slice(0, 500),
      });
    });
  }
  return questions.slice(0, MAX_CLIENT_QUESTIONS);
}

export async function readJsonBody(request: Request, maxBytes: number): Promise<unknown | null> {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > maxBytes) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
  } catch {
    return null;
  }
}
