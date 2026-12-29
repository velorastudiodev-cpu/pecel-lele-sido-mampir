#!/usr/bin/env node
/**
 * Backend Mode Verification & Staff Seeding CLI for Pecel Lele Sido Mampir Mas Koko.
 * Usage:
 *   npm run backend:check
 *   npm run backend:seed-staff
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let val = trimmed.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.resolve(process.cwd(), '.env.local'));
loadEnvFile(path.resolve(process.cwd(), '.env'));

const shouldSeedStaff = process.argv.includes('--seed-staff');
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const memberSecret = process.env.MEMBER_SESSION_SECRET?.trim() ?? '';

console.log('=== Pecel Lele Sido Mampir · Pemeriksaan Backend Mode (Supabase) ===\n');

const missing = [];
if (!url) missing.push('NEXT_PUBLIC_SUPABASE_URL');
if (!anonKey) missing.push('NEXT_PUBLIC_SUPABASE_ANON_KEY');
if (!serviceKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');

if (missing.length > 0) {
  console.error(`ENV BELUM LENGKAP: ${missing.join(', ')}`);
  console.log('\nLangkah cepat:');
  console.log('1. Salin .env.example menjadi .env.local');
  console.log('2. Isi URL, Anon Key, dan Service Role Key dari Supabase > Project Settings > API');
  console.log('3. Jalankan SQL di supabase/migrations/0001_initial_schema.sql pada Supabase SQL Editor');
  console.log(`4. Contoh MEMBER_SESSION_SECRET acak: ${crypto.randomBytes(24).toString('hex')}`);
  process.exit(1);
}

if (memberSecret.length < 32 || memberSecret.includes('ganti-dengan-string-acak')) {
  console.warn(
    `PERINGATAN: MEMBER_SESSION_SECRET belum kuat (min. 32 karakter).\n` +
      `Saran nilai acak siap pakai: ${crypto.randomBytes(24).toString('hex')}\n`
  );
} else {
  console.log('[OK] MEMBER_SESSION_SECRET kuat (>= 32 karakter)');
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const TABLES = [
  'store_settings',
  'menus',
  'rewards',
  'members',
  'orders',
  'order_items',
  'redemption_claims',
  'point_ledger',
  'staff_profiles',
];

async function ensureStaffAccount({ email, password, fullName, role }) {
  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({ perPage: 200 });
  if (listErr) throw new Error(`Gagal membaca Auth users: ${listErr.message}`);

  let user = listData.users.find((u) => (u.email ?? '').toLowerCase() === email.toLowerCase());
  if (!user) {
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, role },
    });
    if (createErr || !created.user) {
      throw new Error(`Gagal membuat akun ${email}: ${createErr?.message ?? 'unknown'}`);
    }
    user = created.user;
    console.log(`[CREATED] Akun Auth ${role}: ${email}`);
  } else {
    console.log(`[EXISTS]  Akun Auth ${role}: ${email}`);
  }

  const { error: profileErr } = await supabase.from('staff_profiles').upsert(
    {
      id: user.id,
      email: email.toLowerCase(),
      full_name: fullName,
      role,
      is_active: true,
    },
    { onConflict: 'id' }
  );
  if (profileErr) {
    throw new Error(`Gagal menyimpan staff_profiles untuk ${email}: ${profileErr.message}`);
  }
  console.log(`[OK]      staff_profiles tersinkron (${fullName} · ${role})`);
}

async function run() {
  let schemaOk = true;
  for (const table of TABLES) {
    const { error } = await supabase.from(table).select('*').limit(1);
    if (error) {
      console.error(`[FAIL] Tabel public.${table}: ${error.message}`);
      schemaOk = false;
    } else {
      const { count } = await supabase.from(table).select('*', { count: 'exact', head: true });
      console.log(`[OK]   Tabel public.${table} (${count ?? 0} baris)`);
    }
  }

  if (!schemaOk) {
    console.error(
      '\nSkema database belum terpasang penuh. Jalankan seluruh isi file supabase/migrations/0001_initial_schema.sql di Supabase SQL Editor lalu ulangi.'
    );
    process.exit(1);
  }

  // Ensure public storage bucket 'warung-media' exists
  const { data: bucket, error: bucketErr } = await supabase.storage.getBucket('warung-media');
  if (bucketErr || !bucket) {
    const { error: createBucketErr } = await supabase.storage.createBucket('warung-media', {
      public: true,
    });
    if (createBucketErr) {
      console.error(`[FAIL] Storage bucket warung-media: ${createBucketErr.message}`);
    } else {
      console.log('[CREATED] Storage bucket publik warung-media');
    }
  } else {
    console.log('[OK]   Storage bucket publik warung-media siap');
  }

  if (shouldSeedStaff) {
    console.log('\n--- Membuat / Menyelaraskan Akun Staf Awal ---');
    const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim() || 'admin@sidomampir.id';
    const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim() || 'SidoMampirAdmin2026!';
    const dapurEmail = process.env.SEED_DAPUR_EMAIL?.trim() || 'dapur@sidomampir.id';
    const dapurPassword = process.env.SEED_DAPUR_PASSWORD?.trim() || 'SidoMampirDapur2026!';

    await ensureStaffAccount({
      email: adminEmail,
      password: adminPassword,
      fullName: 'Mas Koko (Admin)',
      role: 'admin',
    });
    await ensureStaffAccount({
      email: dapurEmail,
      password: dapurPassword,
      fullName: 'Ibu (Dapur)',
      role: 'dapur',
    });
    console.log('\nCatatan: segera ubah password default di Supabase Auth sebelum dipakai produksi.');
  }

  console.log('\n=== BACKEND MODE SIAP DIGUNAKAN ===');
  console.log('Pastikan env yang sama dipasang di Vercel > Project Settings > Environment Variables, lalu cek /api/health.');
}

run().catch((err) => {
  console.error('\nBACKEND_CHECK_ERROR:', err instanceof Error ? err.message : err);
  process.exit(1);
});
