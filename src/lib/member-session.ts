import crypto from 'crypto';
import { cookies } from 'next/headers';

export const MEMBER_COOKIE_NAME = 'smk_member_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 90;

function getSessionSecret(): string {
  const envSecret = process.env.MEMBER_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) return envSecret;
  if (process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    throw new Error('MEMBER_SESSION_SECRET wajib diisi minimal 32 karakter di produksi.');
  }
  // shortcut: local dev fallback secret, set MEMBER_SESSION_SECRET in .env.local before deploy
  return 'dev-only-sido-mampir-mas-koko-local-secret-32chars';
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
}

export function createMemberSessionToken(memberId: string): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const encoded = Buffer.from(JSON.stringify({ memberId, exp })).toString('base64url');
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifyMemberSessionToken(token: string | undefined): { memberId: string } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  const expected = signPayload(encoded);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      memberId?: string;
      exp?: number;
    };
    if (!parsed.memberId || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return { memberId: parsed.memberId };
  } catch {
    return null;
  }
}

export async function getMemberSessionId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(MEMBER_COOKIE_NAME)?.value;
  return verifyMemberSessionToken(token)?.memberId ?? null;
}

export function memberCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  };
}
