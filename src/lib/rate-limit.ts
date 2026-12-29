import { NextResponse } from 'next/server';

// Bounded sliding-window limiter per instance so flood traffic from random IPs cannot exhaust memory
const MAX_TRACKED_KEYS = 5000;
const hits = new Map<string, number[]>();

function pruneIfNeeded(now: number, maxWindowMs: number): void {
  if (hits.size < MAX_TRACKED_KEYS) return;
  for (const [k, timestamps] of hits) {
    const latest = timestamps[timestamps.length - 1] ?? 0;
    if (now - latest > maxWindowMs) {
      hits.delete(k);
    }
    if (hits.size < MAX_TRACKED_KEYS * 0.75) break;
  }
  // If still full under a massive randomized-IP attack, evict oldest entries
  while (hits.size >= MAX_TRACKED_KEYS) {
    const oldestKey = hits.keys().next().value;
    if (!oldestKey) break;
    hits.delete(oldestKey);
  }
}

export function checkRateLimit(key: string, maxRequests = 15, windowMs = 60_000): boolean {
  const now = Date.now();
  pruneIfNeeded(now, Math.max(windowMs, 300_000));

  const prev = hits.get(key);
  const active = prev ? prev.filter((ts) => now - ts < windowMs) : [];
  if (active.length >= maxRequests) {
    hits.set(key, active);
    return false;
  }
  active.push(now);
  hits.set(key, active);
  return true;
}

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip')?.trim() ?? 'local';
}

export function rateLimitExceededResponse(message: string, retryAfterSec = 30): NextResponse {
  return NextResponse.json(
    { error: message },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfterSec),
        'Cache-Control': 'no-store',
      },
    }
  );
}
