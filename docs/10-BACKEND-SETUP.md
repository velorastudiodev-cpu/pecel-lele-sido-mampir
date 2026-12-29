# Aktivasi Backend Mode (Supabase Postgres, Auth, Realtime & Storage)

Aplikasi **Pecel Lele Sido Mampir Mas Koko** otomatis berpindah dari Mode Simulasi ke **Backend Mode Penuh (Supabase)** begitu environment variables Supabase dipasang. Tidak perlu mengubah satu baris kode pun.

## Ringkasan Fitur yang Langsung Aktif di Backend Mode
- **Database Permanen (9 tabel + RLS):** `members`, `menus`, `rewards`, `orders`, `order_items`, `redemption_claims`, `point_ledger`, `store_settings`, `staff_profiles`.
- **Realtime Pesanan Dapur & Kasir:** Pesanan QR meja masuk langsung ke `/admin/pesanan` (HP Mas Koko & HP Ibu) lewat `supabase_realtime`.
- **Transaksi Poin & Tukar Hadiah Atomik:** Eksekusi melalui Postgres RPC `earn_member_points` dan `approve_redemption_claim` (`FOR UPDATE` row lock, anti-replay, anti-double-claim).
- **Upload Foto Menu & QRIS Permanen:** Tersimpan di Supabase Storage bucket publik `warung-media`.
- **RBAC Staf Nyata:** Login Supabase Auth memisahkan hak akses `admin` (Mas Koko) dan `dapur` (HP Ibu).

## Langkah Aktivasi (5 Menit)

### 1. Buat Project Supabase & Jalankan SQL Migration
1. Buat project baru di https://supabase.com (region disarankan: Singapore `ap-southeast-1`).
2. Buka **SQL Editor** di dashboard Supabase.
3. Salin dan jalankan seluruh isi file [`supabase/migrations/0001_initial_schema.sql`](../supabase/migrations/0001_initial_schema.sql).
   - Skema 9 tabel, RLS policies, 2 atomic RPC, Realtime publication, Storage bucket `warung-media`, dan seed awal 20 menu + 10 hadiah akan langsung terpasang.

### 2. Isi `.env.local` untuk Pengujian Lokal & Seed Staf
Salin `.env.example` menjadi `.env.local` lalu lengkapi:

```env
NEXT_PUBLIC_SITE_URL=https://pecel-lele-sido-mampir.vercel.app
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
MEMBER_SESSION_SECRET=<string-acak-minimal-32-karakter>
NEXT_PUBLIC_WARUNG_WA_NUMBER=628xxxxxxxxxx
```

### 3. Verifikasi Skema & Buat Akun Kasir + Dapur Otomatis
Jalankan perintah berikut dari terminal:

```bash
npm run backend:seed-staff
```

Script ini otomatis memverifikasi seluruh 9 tabel, memastikan bucket `warung-media` tersedia, serta membuat akun awal `admin` (Mas Koko) dan `dapur` (Ibu) di Supabase Auth + `staff_profiles`. Kamu juga bisa menyetel `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_DAPUR_EMAIL`, dan `SEED_DAPUR_PASSWORD` di `.env.local` sebelum menjalankannya.

### 4. Pasang Environment Variables di Vercel & Verifikasi `/api/health`
1. Masuk ke **Vercel Dashboard > Project `pecel-lele-sido-mampir` > Settings > Environment Variables**.
2. Tambahkan variabel yang sama (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `MEMBER_SESSION_SECRET`, dan opsional `NEXT_PUBLIC_WARUNG_WA_NUMBER`).
3. Klik **Redeploy** pada deployment terbaru.
4. Buka `https://pecel-lele-sido-mampir.vercel.app/api/health` di browser. Pastikan respons JSON menunjukkan:
   - `"mode": "supabase"`
   - `"databaseReachable": true`
   - `"storageBucketReady": true`
   - `"memberSecretConfigured": true`
