import { NextResponse } from 'next/server';
import { getAdminSupabaseClient } from '@/lib/supabase/admin';
import { isSupabaseAdminConfigured, isSupabaseConfigured } from '@/lib/supabase/config';

export const dynamic = 'force-dynamic';

export async function GET() {
  const clientConfigured = isSupabaseConfigured();
  const adminConfigured = isSupabaseAdminConfigured();
  const rawSecret = process.env.MEMBER_SESSION_SECRET?.trim() ?? '';
  const memberSecretConfigured =
    rawSecret.length >= 32 && !rawSecret.includes('ganti-dengan-string-acak');

  const db = getAdminSupabaseClient();

  if (!db) {
    return NextResponse.json(
      {
        ok: true,
        mode: 'simulation',
        supabaseClientConfigured: clientConfigured,
        supabaseAdminConfigured: adminConfigured,
        databaseReachable: false,
        storageBucketReady: false,
        memberSecretConfigured,
        counts: null,
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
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

    return NextResponse.json(
      {
        ok: databaseReachable,
        mode: 'supabase',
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
      },
      { status: databaseReachable ? 200 : 503 }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        mode: 'supabase',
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
