function firebaseErrorDetails(error: unknown) {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : "unknown";
  const message =
    error instanceof Error ? error.message : typeof error === "string" ? error : "Unknown error";

  return {
    code,
    message: message.replace(
      /(apiKey|access_token|id_token|refresh_token|token|secret|credential)([=:\s]+)[^\s&,]+/gi,
      "$1$2[REDACTED]",
    ),
  };
}

export function logAuthDiagnostic(
  event: string,
  details?: Record<string, boolean | string | null>,
): void {
  if (process.env.NODE_ENV === "development") {
    console.info(`[Clario auth] ${event}`, details ?? {});
  }
}

export function logAuthDiagnosticError(event: string, error: unknown): void {
  if (process.env.NODE_ENV === "development") {
    console.error(`[Clario auth] ${event}`, firebaseErrorDetails(error));
  }
}
