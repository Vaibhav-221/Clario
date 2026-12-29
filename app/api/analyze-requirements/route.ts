import { NextResponse } from "next/server";
import { isFirebaseAdminConfigured, verifyFirebaseIdToken } from "@/lib/firebase/admin";
import { analyzeRequirements, createRequirementAnalysisStarter } from "@/lib/gemini/analysis";

const MAX_BODY_BYTES = 16_384;
const MAX_SOURCE_LENGTH = 12_000;
const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 8;
const requestsByUser = new Map<string, number[]>();
let rateLimitChecks = 0;

async function readLimitedBody(request: Request): Promise<string | null> {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) return null;

  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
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
  return new TextDecoder().decode(bytes);
}

function isRateLimited(uid: string): boolean {
  const now = Date.now();
  rateLimitChecks += 1;
  if (rateLimitChecks % 64 === 0 || requestsByUser.size > 10_000) {
    for (const [userId, timestamps] of requestsByUser) {
      const active = timestamps.filter((time) => now - time < RATE_WINDOW_MS);
      if (active.length) requestsByUser.set(userId, active);
      else requestsByUser.delete(userId);
    }
  }
  const recent = (requestsByUser.get(uid) ?? []).filter((time) => now - time < RATE_WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    requestsByUser.set(uid, recent);
    return true;
  }
  recent.push(now);
  requestsByUser.set(uid, recent);
  return false;
}

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization");
  const match = authorization?.match(/^Bearer (.+)$/i);
  if (!match) {
    return NextResponse.json({ error: "Sign in to analyze requirements." }, { status: 401 });
  }

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Firebase server credentials are missing or malformed. Check the Admin private_key value in .env.local." },
      { status: 503 },
    );
  }

  let uid: string;
  try {
    uid = await verifyFirebaseIdToken(match[1]);
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String(error.code)
        : "unknown";
    if (code.startsWith("app/")) {
      console.error("Firebase Admin credential verification failed", code);
      return NextResponse.json(
        { error: "Firebase server credentials could not be loaded. Check the Admin private_key value and restart the server." },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: "Your session is invalid. Sign in again." }, { status: 401 });
  }

  if (isRateLimited(uid)) {
    return NextResponse.json(
      { error: "You’ve reached the analysis limit for this minute. Please try again shortly." },
      { status: 429 },
    );
  }

  const bodyText = await readLimitedBody(request);
  if (!bodyText) {
    return NextResponse.json({ error: "The request is empty or too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(bodyText);
  } catch {
    return NextResponse.json({ error: "The request body is invalid." }, { status: 400 });
  }

  const sourceText =
    typeof body === "object" && body !== null && "sourceText" in body
      ? (body as { sourceText?: unknown }).sourceText
      : undefined;
  if (typeof sourceText !== "string" || !sourceText.trim()) {
    return NextResponse.json({ error: "Paste a client request to analyze." }, { status: 400 });
  }
  if (sourceText.length > MAX_SOURCE_LENGTH) {
    return NextResponse.json({ error: "Keep the client request under 12,000 characters." }, { status: 413 });
  }

  try {
    const analysis = await analyzeRequirements(sourceText.trim());
    return NextResponse.json({ analysis, source: "gemini" }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown error";
    if (["GEMINI_ANALYSIS_TIMEOUT", "GEMINI_ANALYSIS_RATE_LIMIT", "GEMINI_ANALYSIS_UNAVAILABLE", "GEMINI_ANALYSIS_CONNECTION"].includes(reason)) {
      console.warn("Requirement analysis saved as a starter after Gemini was unavailable", { reason });
      return NextResponse.json({ analysis: createRequirementAnalysisStarter(sourceText.trim()), source: "starter" }, { headers: { "Cache-Control": "no-store" } });
    }
    console.error("Requirement analysis failed", { name: error instanceof Error ? error.name : "UnknownError", reason });
    if (reason === "Gemini is not configured.") {
      return NextResponse.json({ error: "Gemini is not configured on the server yet." }, { status: 503 });
    }
    if (reason === "GEMINI_ANALYSIS_AUTH") {
      return NextResponse.json({ error: "Gemini rejected the server API key. Check GEMINI_API_KEY in the server environment." }, { status: 502 });
    }
    if (reason === "GEMINI_ANALYSIS_MODEL_NOT_FOUND") {
      return NextResponse.json({ error: "Gemini could not find the configured model. Check GEMINI_MODEL in the server environment." }, { status: 502 });
    }
    if (reason === "GEMINI_ANALYSIS_TIMEOUT") {
      return NextResponse.json({ error: "Gemini took too long. Try the analysis again." }, { status: 504 });
    }
    if (reason === "GEMINI_ANALYSIS_RATE_LIMIT") {
      return NextResponse.json({ error: "Gemini is rate limited. Try again shortly." }, { status: 429 });
    }
    return NextResponse.json({ error: "Clario couldn’t analyze this request right now. Please try again." }, { status: 503 });
  }
}
