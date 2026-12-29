import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from './supabase/server';
import { getAdminSupabaseClient } from './supabase/admin';
import { isSupabaseConfigured } from './supabase/config';
import type { StaffRole, StaffUser } from './types';

export const LOCAL_STAFF_COOKIE = 'smk_local_staff';
export const STAFF_DEVICE_COOKIE = 'smk_staff_device';
export const MAX_STAFF_DEVICES = 2;
const DEVICE_COOKIE_TTL_SECONDS = 60 * 60 * 24 * 180;

const DEFAULT_ALLOWED_EMAILS = ['admin@sidomampir.id', 'dapur@sidomampir.id'];

const LOCAL_STAFF_ACCOUNTS: Record<string, StaffUser & { password: string }> = {
  'admin@sidomampir.local': {
    id: 'local-staff-admin',
    email: 'admin@sidomampir.local',
    fullName: 'Developer (Admin)',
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

export interface StaffDeviceSlot {
  staffId: string;
  email: string;
  fullName: string;
  role: StaffRole;
  isBound: boolean;
  deviceLabel: string | null;
  boundAt: string | null;
}

// Local-dev fallback device map when Supabase env is absent
const globalForLocalDevices = globalThis as unknown as {
  __smkLocalDevices?: Record<string, { deviceId: string; label: string; boundAt: string }>;
};

function getLocalDeviceMap() {
  if (!globalForLocalDevices.__smkLocalDevices) {
    globalForLocalDevices.__smkLocalDevices = {};
  }
  return globalForLocalDevices.__smkLocalDevices;
}

export function getAllowedStaffEmails(): string[] {
  const raw = process.env.STAFF_ALLOWED_EMAILS?.trim();
  if (!raw) return DEFAULT_ALLOWED_EMAILS;
  const list = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, MAX_STAFF_DEVICES);
  return list.length > 0 ? list : DEFAULT_ALLOWED_EMAILS;
}

export function isEmailAllowedStaff(email: string): boolean {
  const clean = email.trim().toLowerCase();
  if (!isSupabaseConfigured()) {
    return Boolean(LOCAL_STAFF_ACCOUNTS[clean]);
  }
  return getAllowedStaffEmails().includes(clean);
}

function getSigningSecret(): string {
  return process.env.MEMBER_SESSION_SECRET?.trim() || 'dev-only-local-staff-secret-32chars';
}

export function signDeviceCookie(deviceId: string): string {
  const sig = crypto.createHmac('sha256', getSigningSecret()).update(deviceId).digest('base64url');
  return `${deviceId}.${sig}`;
}

export function verifyDeviceCookie(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [deviceId, sig] = parts;
  if (!deviceId || deviceId.length < 12) return null;
  const expected = crypto
    .createHmac('sha256', getSigningSecret())
    .update(deviceId)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return deviceId;
}

export function parseDeviceLabel(userAgent: string | null): string {
  const ua = userAgent ?? '';
  const os = /Android/i.test(ua)
    ? 'Android'
    : /iPhone|iPad|iOS/i.test(ua)
      ? 'iPhone / iOS'
      : /Windows/i.test(ua)
        ? 'Windows'
        : /Macintosh|Mac OS/i.test(ua)
          ? 'macOS'
          : /Linux/i.test(ua)
            ? 'Linux'
            : 'Perangkat';
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua)
      ? 'Chrome'
      : /Safari\//i.test(ua)
        ? 'Safari'
        : /Firefox\//i.test(ua)
          ? 'Firefox'
          : 'Browser';
  return `${os} · ${browser}`;
}

export function deviceCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DEVICE_COOKIE_TTL_SECONDS,
  };
}

export function signLocalStaffToken(email: string): string {
  const payload = Buffer.from(JSON.stringify({ email, exp: Date.now() + 86400_000 * 7 })).toString(
    'base64url'
  );
  const sig = crypto.createHmac('sha256', getSigningSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyLocalStaffToken(token: string | undefined): StaffUser | null {
  if (!token || isSupabaseConfigured()) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getSigningSecret())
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

/**
 * Enforces hard max 2 devices (1 trusted device per allowed staff account: Developer + HP Ibu).
 * Stores the binding in Supabase Auth `app_metadata` (server-only, tamper-proof, zero migration).
 */
export async function bindOrVerifyStaffDevice(params: {
  staffId: string;
  email: string;
  existingCookieDeviceId: string | null;
  userAgent: string | null;
}): Promise<
  | { ok: true; deviceId: string; isNewlyBound: boolean }
  | { ok: false; reason: string }
> {
  const label = parseDeviceLabel(params.userAgent);
  const nowIso = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const map = getLocalDeviceMap();
    const existing = map[params.staffId];
    if (existing) {
      if (params.existingCookieDeviceId && params.existingCookieDeviceId === existing.deviceId) {
        return { ok: true, deviceId: existing.deviceId, isNewlyBound: false };
      }
      return {
        ok: false,
        reason: `Akun ini sudah terkunci di perangkat terdaftar (${existing.label}). Batas maksimal 2 perangkat aktif (Developer & HP Ibu).`,
      };
    }
    if (Object.keys(map).length >= MAX_STAFF_DEVICES) {
      return {
        ok: false,
        reason: 'Batas maksimal 2 perangkat aktif sudah penuh. Hubungi Developer untuk reset perangkat.',
      };
    }
    const newId = params.existingCookieDeviceId || crypto.randomUUID();
    map[params.staffId] = { deviceId: newId, label, boundAt: nowIso };
    return { ok: true, deviceId: newId, isNewlyBound: true };
  }

  const admin = getAdminSupabaseClient();
  if (!admin) {
    return { ok: false, reason: 'Konfigurasi server keamanan perangkat belum siap.' };
  }

  const { data: userRes, error: userErr } = await admin.auth.admin.getUserById(params.staffId);
  if (userErr || !userRes?.user) {
    return { ok: false, reason: 'Gagal memverifikasi status perangkat akun.' };
  }

  const meta = (userRes.user.app_metadata ?? {}) as Record<string, unknown>;
  const boundDeviceId =
    typeof meta.trusted_device_id === 'string' && meta.trusted_device_id.length > 0
      ? meta.trusted_device_id
      : null;
  const boundLabel =
    typeof meta.trusted_device_label === 'string' ? meta.trusted_device_label : 'Perangkat lain';

  if (boundDeviceId) {
    if (params.existingCookieDeviceId && params.existingCookieDeviceId === boundDeviceId) {
      return { ok: true, deviceId: boundDeviceId, isNewlyBound: false };
    }
    return {
      ok: false,
      reason: `Akses ditolak: akun ini sudah terkunci di perangkat terdaftar (${boundLabel}). Maksimal 2 perangkat (Developer & HP Ibu). Reset perangkat dari panel Developer jika ganti HP.`,
    };
  }

  // Verify global cap across all staff accounts (hard max 2 devices total)
  const { data: listData } = await admin.auth.admin.listUsers({ perPage: 50 });
  const allowedSet = new Set(getAllowedStaffEmails());
  let boundCount = 0;
  for (const u of listData?.users ?? []) {
    if (!u.email || !allowedSet.has(u.email.toLowerCase())) continue;
    const uMeta = (u.app_metadata ?? {}) as Record<string, unknown>;
    if (typeof uMeta.trusted_device_id === 'string' && uMeta.trusted_device_id.length > 0) {
      boundCount += 1;
    }
  }

  if (boundCount >= MAX_STAFF_DEVICES) {
    return {
      ok: false,
      reason: 'Batas maksimal 2 perangkat aktif sudah penuh. Reset salah satu perangkat terlebih dahulu.',
    };
  }

  const newDeviceId = crypto.randomUUID();
  const { error: updateErr } = await admin.auth.admin.updateUserById(params.staffId, {
    app_metadata: {
      ...meta,
      trusted_device_id: newDeviceId,
      trusted_device_label: label,
      trusted_device_bound_at: nowIso,
    },
  });

  if (updateErr) {
    return { ok: false, reason: 'Gagal mengunci perangkat baru ke akun staf.' };
  }

  return { ok: true, deviceId: newDeviceId, isNewlyBound: true };
}

export async function listStaffDeviceSlots(): Promise<StaffDeviceSlot[]> {
  if (!isSupabaseConfigured()) {
    const map = getLocalDeviceMap();
    return Object.values(LOCAL_STAFF_ACCOUNTS).map((acc) => {
      const bound = map[acc.id];
      return {
        staffId: acc.id,
        email: acc.email,
        fullName: acc.fullName,
        role: acc.role,
        isBound: Boolean(bound),
        deviceLabel: bound?.label ?? null,
        boundAt: bound?.boundAt ?? null,
      };
    });
  }

  const admin = getAdminSupabaseClient();
  if (!admin) return [];

  const allowed = getAllowedStaffEmails();
  const [{ data: profiles }, { data: authList }] = await Promise.all([
    admin
      .from('staff_profiles')
      .select('id, email, full_name, role, is_active')
      .eq('is_active', true),
    admin.auth.admin.listUsers({ perPage: 50 }),
  ]);

  const authById = new Map((authList?.users ?? []).map((u) => [u.id, u]));
  return (profiles ?? [])
    .filter((p) => allowed.includes(String(p.email).toLowerCase()))
    .map((p) => {
      const u = authById.get(String(p.id));
      const meta = ((u?.app_metadata ?? {}) as Record<string, unknown>) || {};
      const boundId = typeof meta.trusted_device_id === 'string' ? meta.trusted_device_id : null;
      return {
        staffId: String(p.id),
        email: String(p.email),
        fullName: String(p.full_name),
        role: p.role as StaffRole,
        isBound: Boolean(boundId),
        deviceLabel: typeof meta.trusted_device_label === 'string' ? meta.trusted_device_label : null,
        boundAt: typeof meta.trusted_device_bound_at === 'string' ? meta.trusted_device_bound_at : null,
      };
    });
}

export async function resetStaffDeviceSlot(staffId: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    const map = getLocalDeviceMap();
    delete map[staffId];
    return;
  }

  const admin = getAdminSupabaseClient();
  if (!admin) throw new Error('Supabase admin belum dikonfigurasi.');

  const { data: userRes, error: userErr } = await admin.auth.admin.getUserById(staffId);
  if (userErr || !userRes?.user) {
    throw new Error('Akun staf tidak ditemukan.');
  }

  const meta = { ...((userRes.user.app_metadata ?? {}) as Record<string, unknown>) };
  meta.trusted_device_id = null;
  meta.trusted_device_label = null;
  meta.trusted_device_bound_at = null;

  const { error } = await admin.auth.admin.updateUserById(staffId, { app_metadata: meta });
  if (error) throw new Error('Gagal mereset izin perangkat.');
}

export async function getCurrentStaff(): Promise<StaffUser | null> {
  const store = await cookies();
  const cookieDeviceId = verifyDeviceCookie(store.get(STAFF_DEVICE_COOKIE)?.value);

  if (!isSupabaseConfigured()) {
    const localStaff = verifyLocalStaffToken(store.get(LOCAL_STAFF_COOKIE)?.value);
    if (!localStaff) return null;
    const bound = getLocalDeviceMap()[localStaff.id];
    if (bound && cookieDeviceId !== bound.deviceId) return null;
    return localStaff;
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email) return null;

  // Enforce strict 2-person allowlist on every request
  if (!isEmailAllowedStaff(user.email)) return null;

  // Enforce strict bound-device cookie check on every request (0 extra DB queries via app_metadata)
  const meta = (user.app_metadata ?? {}) as Record<string, unknown>;
  const boundDeviceId =
    typeof meta.trusted_device_id === 'string' && meta.trusted_device_id.length > 0
      ? meta.trusted_device_id
      : null;

  if (!boundDeviceId || !cookieDeviceId || cookieDeviceId !== boundDeviceId) {
    return null;
  }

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
        { error: 'Sesi staf belum aktif atau perangkat tidak terdaftar. Silakan masuk ulang.' },
        { status: 401 }
      ),
    };
  }
  if (!allowedRoles.includes(staff.role)) {
    return {
      staff: null,
      error: NextResponse.json(
        { error: 'Akses ditolak. Fitur ini khusus Developer / Admin.' },
        { status: 403 }
      ),
    };
  }
  return { staff, error: null };
}
