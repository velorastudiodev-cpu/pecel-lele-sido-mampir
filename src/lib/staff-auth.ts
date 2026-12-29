import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from './supabase/server';
import { getAdminSupabaseClient } from './supabase/admin';
import { isSupabaseConfigured } from './supabase/config';
import type { StaffRole, StaffUser } from './types';

export const LOCAL_STAFF_COOKIE = 'smk_local_staff';

const LOCAL_STAFF_ACCOUNTS: Record<string, StaffUser & { password: string }> = {
  'admin@sidomampir.local': {
    id: 'local-staff-admin',
    email: 'admin@sidomampir.local',
    fullName: 'Mas Koko (Admin)',
    role: 'admin',
    password: 'admin123',
    isLocalDemo: true,
  },
  'dapur@sidomampir.local': {
    id: 'local-staff-dapur',
    email: 'dapur@sidomampir.local',
    fullName: 'Ibu (Dapur)',
    role: 'dapur',
    password: 'dapur123',
    isLocalDemo: true,
  },
};

function getLocalStaffSecret(): string {
  return process.env.MEMBER_SESSION_SECRET?.trim() || 'dev-only-local-staff-secret-32chars';
}

export function signLocalStaffToken(email: string): string {
  const payload = Buffer.from(JSON.stringify({ email, exp: Date.now() + 86400_000 * 7 })).toString(
    'base64url'
  );
  const sig = crypto.createHmac('sha256', getLocalStaffSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyLocalStaffToken(token: string | undefined): StaffUser | null {
  if (!token || isSupabaseConfigured()) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getLocalStaffSecret())
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      email?: string;
      exp?: number;
    };
    if (!parsed.email || !parsed.exp || parsed.exp < Date.now()) return null;
    const account = LOCAL_STAFF_ACCOUNTS[parsed.email];
    if (!account) return null;
    return {
      id: account.id,
      email: account.email,
      fullName: account.fullName,
      role: account.role,
      isLocalDemo: true,
    };
  } catch {
    return null;
  }
}

// Local dev staff login works ONLY when Supabase env vars are not configured.
export function authenticateLocalStaff(email: string, password: string): StaffUser | null {
  if (isSupabaseConfigured()) return null;
  const key = email.trim().toLowerCase();
  const account = LOCAL_STAFF_ACCOUNTS[key];
  if (!account || account.password !== password) return null;
  return {
    id: account.id,
    email: account.email,
    fullName: account.fullName,
    role: account.role,
    isLocalDemo: true,
  };
}

export async function getCurrentStaff(): Promise<StaffUser | null> {
  if (!isSupabaseConfigured()) {
    const store = await cookies();
    return verifyLocalStaffToken(store.get(LOCAL_STAFF_COOKIE)?.value);
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const reader = getAdminSupabaseClient() ?? supabase;
  const { data: profile } = await reader
    .from('staff_profiles')
    .select('id, email, full_name, role, is_active')
    .eq('id', user.id)
    .eq('is_active', true)
    .maybeSingle();

  if (!profile) return null;

  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    role: profile.role as StaffRole,
  };
}

export async function requireStaffApi(allowedRoles: StaffRole[] = ['admin', 'dapur']): Promise<
  | { staff: StaffUser; error: null }
  | { staff: null; error: NextResponse }
> {
  const staff = await getCurrentStaff();
  if (!staff) {
    return {
      staff: null,
      error: NextResponse.json(
        { error: 'Sesi staf belum aktif. Silakan masuk terlebih dahulu.' },
        { status: 401 }
      ),
    };
  }
  if (!allowedRoles.includes(staff.role)) {
    return {
      staff: null,
      error: NextResponse.json(
        { error: 'Akses ditolak. Fitur ini khusus Admin (Mas Koko).' },
        { status: 403 }
      ),
    };
  }
  return { staff, error: null };
}
