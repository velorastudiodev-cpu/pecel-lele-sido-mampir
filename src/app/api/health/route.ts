import { NextResponse } from 'next/server';
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from '@/lib/rate-limit';
import { MAX_STAFF_DEVICES } from '@/lib/staff-auth';
import { getAdminSupabaseClient } from '@/lib/supabase/admin';
import { isSupabaseAdminConfigured, isSupabaseConfigured } from '@/lib/supabase/config';

export const dynamic = 'force-dynamic';

const HEALTH_CACHE_TTL_MS = 15_000;
const globalForHealth = globalThis as unknown as {
  __smkHealthCache?: { payload: Record<string, unknown>; status: number; expiresAt: number };
};

export async function GET(request: Request) {
  const ip = getClientIp(request);
  if (!checkRateLimit(`health:${ip}`, 30, 60_000)) {
    return rateLimitExceededResponse('Terlalu banyak permintaan health check.', 30);
  }

  const now = Date.now();
  if (globalForHealth.__smkHealthCache && globalForHealth.__smkHealthCache.expiresAt > now) {
    return NextResponse.json(globalForHealth.__smkHealthCache.payload, {
      status: globalForHealth.__smkHealthCache.status,
      headers: { 'Cache-Control': 'public, max-age=10' },
    });
  }

  const surface = process.env.APP_SURFACE?.trim().toLowerCase() || 'all';
  const clientConfigured = isSupabaseConfigured();
  const adminConfigured = isSupabaseAdminConfigured();
  const rawSecret = process.env.MEMBER_SESSION_SECRET?.trim() ?? '';
  const memberSecretConfigured =
    rawSecret.length >= 32 && !rawSecret.includes('ganti-dengan-string-acak');

  const db = getAdminSupabaseClient();

  if (!db) {
    const payload = {
      ok: true,
      mode: 'simulation',
      surface,
      maxStaffDevices: MAX_STAFF_DEVICES,
      supabaseClientConfigured: clientConfigured,
      supabaseAdminConfigured: adminConfigured,
      databaseReachable: false,
      storageBucketReady: false,
      memberSecretConfigured,
      counts: null,
      timestamp: new Date().toISOString(),
    };
    globalForHealth.__smkHealthCache = { payload, status: 200, expiresAt: now + HEALTH_CACHE_TTL_MS };
    return NextResponse.json(payload, { status: 200 });
  }

  try {
    const [settingsRes, menusRes, rewardsRes, staffRes, bucketRes] = await Promise.all([
      db.from('store_settings').select('id').eq('id', 1).maybeSingle(),
      db.from('menus').select('id', { count: 'exact', head: true }),
      db.from('rewards').select('id', { count: 'exact', head: true }),
      db.from('staff_profiles').select('id', { count: 'exact', head: true }),
      db.storage.getBucket('warung-media'),
    ]);

    const databaseReachable = !settingsRes.error && !menusRes.error && !rewardsRes.error;
    const storageBucketReady = !bucketRes.error && Boolean(bucketRes.data);
    const status = databaseReachable ? 200 : 503;

    const payload = {
      ok: databaseReachable,
      mode: 'supabase',
      surface,
      maxStaffDevices: MAX_STAFF_DEVICES,
      supabaseClientConfigured: clientConfigured,
      supabaseAdminConfigured: adminConfigured,
      databaseReachable,
      storageBucketReady,
      memberSecretConfigured,
      counts: databaseReachable
        ? {
            menus: menusRes.count ?? 0,
            rewards: rewardsRes.count ?? 0,
            staff: staffRes.count ?? 0,
            settingsInitialized: Boolean(settingsRes.data),
          }
        : null,
      timestamp: new Date().toISOString(),
    };

    globalForHealth.__smkHealthCache = { payload, status, expiresAt: now + HEALTH_CACHE_TTL_MS };
    return NextResponse.json(payload, {
      status,
      headers: { 'Cache-Control': 'public, max-age=10' },
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        mode: 'supabase',
        surface,
        maxStaffDevices: MAX_STAFF_DEVICES,
        supabaseClientConfigured: clientConfigured,
        supabaseAdminConfigured: adminConfigured,
        databaseReachable: false,
        storageBucketReady: false,
        memberSecretConfigured,
        counts: null,
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
