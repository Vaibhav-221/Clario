import "server-only";

export function createRateLimiter(maxRequests: number, windowMs = 60_000) {
  const requests = new Map<string, number[]>();
  return (key: string): boolean => {
    const now = Date.now();
    if (requests.size > 10_000) requests.clear();
    const recent = (requests.get(key) ?? []).filter((time) => now - time < windowMs);
    const limited = recent.length >= maxRequests;
    if (!limited) recent.push(now);
    requests.set(key, recent);
    return limited;
  };
}
