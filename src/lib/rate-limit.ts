// shortcut: in-memory sliding window per Node instance, upgrade to Redis if deployed across multiple regions
const hits = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests = 15, windowMs = 60_000): boolean {
  const now = Date.now();
  const prev = hits.get(key) ?? [];
  const active = prev.filter((ts) => now - ts < windowMs);
  if (active.length >= maxRequests) {
    hits.set(key, active);
    return false;
  }
  active.push(now);
  hits.set(key, active);
  return true;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') ?? 'local';
}
