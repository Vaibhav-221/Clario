export function aiErrorMessage(error: unknown, fallback: string): string {
  const status = typeof error === "object" && error !== null && "status" in error ? Number(error.status) : 0;
  if (status === 503) return "The AI model is busy right now. Wait a minute and try again.";
  if (status === 429) return "The AI quota is used up for now. Try again later.";
  return fallback;
}
