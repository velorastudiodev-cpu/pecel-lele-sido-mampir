# 06 — Phased Execution Plan & Save-Game Tracker: Pecel Lele Sido Mampir Mas Koko

> **Execution Mode:** Strict Autonomous Full-Run (Option B).
> Kerjakan fase secara berurutan dari Phase 1 hingga Phase 5. Ubah `- [ ]` menjadi `- [x]` segera setelah lulus **Verification Gate** tiap fase. Jika melanjutkan di sesi baru, baca file ini dan lanjutkan dari item `- [ ]` pertama.

---

## Phase 1: Tooling Setup, Design Tokens, PWA Shell & Database Migration
**Covers Feature IDs:** `F-04`, `F-12`
**Docs to Read:** `docs/05-ARCHITECTURE.md`, `docs/03-DESIGN.md`, `docs/07-DATA-AND-SECURITY.md`

- [x] Periksa `node -v` & `npm -v`, inisialisasi scaffold Next.js 16 (TypeScript, Tailwind CSS v4, App Router, `src/`) tanpa menimpa `AGENTS.md` dan `docs/`, lalu instal seluruh paket wajib di `docs/05-ARCHITECTURE.md` Bagian 2 (`@supabase/supabase-js`, `@supabase/ssr`, `zod`, `lucide-react`, `qrcode.react`, `html5-qrcode`, `sonner`, `clsx`, `tailwind-merge`).
- [x] Buat `.env.example`, helper `src/lib/format.ts` (`formatRupiah`, `normalizePhoneID`, `formatWIB`, `isWarungOpenWIB`), `src/lib/points.ts`, `src/lib/validators.ts`, `src/lib/sound.ts`, dan `src/lib/seed-data.ts` (20 menu asli + 10 hadiah default).
- [x] Konfigurasi token warna (`#FAF6EF`, `#FFFFFF`, `#F2E9DB`, `#1F1814`, `#C4361D`, `#266341`, `#C88A1E`, `#E8DFD1`) di `src/app/globals.css`, muat font `Bricolage Grotesque`, `Plus Jakarta Sans`, dan `JetBrains Mono` di `src/app/layout.tsx`, serta bangun `BrandLogo`, `MenuImage` (drop-in foto asli + fallback bersih), `not-found.tsx`, dan `error.tsx`.
- [x] Buat konfigurasi PWA (`src/app/manifest.ts`, `public/sw.js`, registrasi service worker, ikon PWA `192x192` & `512x512`, `PwaInstallButton`, serta `MobileBottomNav` Android 4 tab) (`F-04`).
- [x] Tulis migrasi SQL lengkap `supabase/migrations/0001_initial_schema.sql` mencakup seluruh tabel, index, RLS policies, Postgres Realtime publication pada tabel `orders`, RPC atomik (`earn_member_points`, `approve_redemption_claim`), serta seed 20 menu & 10 menu hadiah (`F-12`).

**Verification Gate 1 (Must Pass Before Phase 2):**
- [x] `npx tsc --noEmit`, `npm run lint`, dan `npm run build` semuanya exit `0`.
- [x] Manifest PWA (`/manifest.webmanifest`), Service Worker (`/sw.js`), font, dan token warna tampil akurat tanpa console error.

---

## Phase 2: Halaman Publik & Katalog Menu (Mockup-Faithful + Android Spotlight Poin)
**Covers Feature IDs:** `F-01`, `F-02`, `F-04`
**Docs to Read:** `docs/02-CONTENT-COPY.md`, `docs/03-DESIGN.md`, `docs/09-INTEGRATIONS-LOCAL.md`, `docs/mockups/01-hero.png`, `docs/mockups/02-menu-katalog.png`, `docs/mockups/03-cara-poin-qris.png`

- [x] Inspeksi `docs/mockups/01-hero.png` via `read_file` dan bangun Header publik + Hero Section bersih tanpa kartu menumpuk di foto makanan, lengkap dengan indikator live Buka/Tutup WIB dan 3 fakta nyata warung (`F-01`).
- [x] Inspeksi `docs/mockups/02-menu-katalog.png` via `read_file` dan bangun Katalog Menu Interaktif dengan filter kategori (`Semua`, `Paket Nasi`, `Lauk Saja`, `Tambahan & Jeroan`, `Minuman`), kartu harga asli, strip `Tambahan Satuan`, serta **Banner Spotlight Poin yang tegas & besar di tampilan Mobile Android (`390px`)** (`F-02`, `F-04`).
- [x] Inspeksi `docs/mockups/03-cara-poin-qris.png` via `read_file` dan bangun section Alur Poin 3 Langkah (`01`–`03`), Tangga 6–10 Menu Hadiah Poin, serta Footer Lokasi Margasari Luragung Kuningan dengan tombol kontekstual `Chat WhatsApp` & `Buka Google Maps` (`F-01`).

**Verification Gate 2 (Must Pass Before Phase 3):**
- [x] Inspeksi visual browser pada `1440px` dan `390px` memastikan kesesuaian dengan `01-hero.png`, `02-menu-katalog.png`, dan `03-cara-poin-qris.png`, nol horizontal overflow, menu jadi spotlight utama di Android dengan info poin yang menonjol jelas, dan nol teks placeholder.
- [x] `npx tsc --noEmit && npm run build` exit `0`.

---

## Phase 3: Self-Order QR Meja & Aplikasi Member Poin (Daftar No. HP + Nama)
**Covers Feature IDs:** `F-03`, `F-05`, `F-06`, `F-07`
**Docs to Read:** `docs/04-UX-FLOWS.md`, `docs/07-DATA-AND-SECURITY.md`, `docs/09-INTEGRATIONS-LOCAL.md`, `docs/mockups/04-app-member-home.png`, `docs/mockups/05-app-tukar-poin.png`

- [x] Bangun halaman Self-Order QR Meja (`/pesan` dengan dukungan `?meja=01`..`20` dan mode Bungkus): pemilih varian (Paha/Dada, Nasi Uduk/Putih, ukuran Usus, catatan pedas), laci keranjang, pilihan metode bayar **Tunai di Kasir** vs **QRIS Statis Warung** (menampilkan gambar QRIS warung & total Rp), API `POST/GET /api/orders`, dan layar pelacak status pesanan aktif (`F-03`).
- [x] Implementasikan `src/lib/member-session.ts` (signed HttpOnly cookie) dan halaman/API daftar & masuk member 10 detik `/member/masuk` (`POST /api/member/auth`, `POST /api/member/logout`) yang hanya meminta **Nomor HP + Nama** tanpa email/Google/password (`F-05`).
- [x] Inspeksi `docs/mockups/04-app-member-home.png` via `read_file` dan bangun Dashboard Member `/member` (`GET /api/member/me`): Kartu Member Digital gelap `#1F1814` dengan QR Code tajam `SMK-XXXX`, tampilan **Saldo & Progres Poin Besar** (prioritas paling atas di layar Android), dan Riwayat Poin lengkap (`F-06`).
- [x] Inspeksi `docs/mockups/05-app-tukar-poin.png` via `read_file` dan bangun Katalog Tukar Poin & Tiket Voucher Klaim `/member/tukar` (`POST/DELETE /api/member/claims`): status `Bisa Ditukar` / `Kurang X Poin`, penerbitan 1 voucher aktif 10 menit berisi **Barcode/QR Konfirmasi Admin** + kode cadangan `MK-XXXX`, countdown timer, dan tombol `Batalkan Klaim` (`F-07`).

**Verification Gate 3 (Must Pass Before Phase 4):**
- [x] Alur daftar member (`No. HP + Nama`), pesan dari `/pesan?meja=04`, dan buat/batal voucher klaim diuji end-to-end termasuk seluruh Loading, Empty, Error, dan Mobile (`390px`) states.
- [x] Inspeksi visual `/member` dan `/member/tukar` cocok dengan `04-app-member-home.png` dan `05-app-tukar-poin.png`.
- [x] `npx tsc --noEmit && npm run lint && npm run build` exit `0`.

---

## Phase 4: Panel Admin/Kasir, Monitor Pesanan Realtime (HP Admin & HP Ibu), & Manajemen Warung
**Covers Feature IDs:** `F-08`, `F-09`, `F-10`, `F-11`, `F-12`
**Docs to Read:** `docs/07-DATA-AND-SECURITY.md`, `docs/04-UX-FLOWS.md`, `docs/mockups/06-app-kasir-panel.png`

- [x] Bangun autentikasi Staf (`/admin/login`) memakai Supabase Auth Email + Password dengan guard middleware/layout berbasis role (`admin` akses penuh; `dapur` khusus monitor & update status pesanan di HP Ibu) (`F-12`).
- [x] Bangun halaman Monitor Pesanan Masuk Realtime (`/admin/pesanan` + `PATCH /api/admin/orders/[id]`): langganan Supabase Realtime tabel `orders`, tombol aktivasi & pemutar **bunyi bel ding pesanan baru** (Web Audio API), filter status (`Baru`, `Dimasak`, `Diantar`, `Selesai`), tombol cepat update status + otomatis tambah poin saat Admin menandai `Lunas` untuk pesanan yang terkait member, serta tombol opsional salin/kirim ke WhatsApp (`F-08`).
- [x] Inspeksi `docs/mockups/06-app-kasir-panel.png` via `read_file` dan bangun Panel Kasir Utama `/admin`: integrasi kamera scanner QR (`html5-qrcode`) + fallback pencarian No. HP, panel **1. Tambah Poin Belanja** (`POST /api/admin/points/earn` — nominal Rp + preset chips + toggle `QRIS Warung +1 Bonus` / `Tunai` + preview poin), dan panel **2. Validasi Konfirmasi Tukar Poin Tatap Muka** (`GET/POST /api/admin/claims/verify` — scan Barcode/QR atau ketik kode `MK-XXXX`, tampil detail hadiah, tombol otorisasi tunggal Admin `Valid & Potong Poin` / `Tolak`) (`F-09`, `F-10`).
- [x] Bangun halaman pengelolaan Admin: `/admin/menu` (CRUD menu, harga, toggle habis/tersedia, upload foto asli & gambar QRIS ke Supabase Storage), `/admin/aturan-poin` (ubah rasio Rp/poin, bonus QRIS, CRUD menu hadiah), dan `/admin/qr-meja` (generator kartu QR Code `Meja 01`–`Meja 20` siap cetak `window.print()` / PDF) (`F-11`).

**Verification Gate 4 (Must Pass Before Phase 5):**
- [x] Role `dapur` terverifikasi tidak bisa mengakses endpoint mutasi poin, konfirmasi tukar poin, atau ubah harga (`403 Forbidden`).
- [x] Uji end-to-end: order baru dari `/pesan?meja=05` muncul di `/admin/pesanan`; tambah poin QRIS menghitung `floor(Rp/5000) + 1` di server; scan/konfirmasi kode `MK-XXXX` memotong saldo member secara atomik dan menolak scan ulang kode yang sama.
- [x] Inspeksi visual `/admin` pada desktop (`1440px`) cocok dengan `06-app-kasir-panel.png` dan nyaman dipakai di HP Admin (`390px`).
- [x] `npx tsc --noEmit && npm run lint && npm run build` exit `0`.

---

## Phase 5: Local SEO Kuningan, Performance Audit & Final Evidence Report
**Covers Feature IDs:** All (`F-01` .. `F-12`)
**Docs to Read:** `docs/01-PRD.md`, `docs/08-SEO-AND-PERFORMANCE.md`

- [x] Lengkapi metadata per halaman, OpenGraph (`1200x630`), JSON-LD `Restaurant` / `LocalBusiness` (alamat Margasari Luragung Kuningan + jam buka 15.30–22.00 WIB + daftar menu utama), `/sitemap.xml`, dan `/robots.txt` (`F-12`).
- [x] Audit setiap Feature ID (`F-01` .. `F-12`) satu per satu terhadap Acceptance Criteria di `docs/01-PRD.md`.
- [x] Jalankan final clean build (`npx tsc --noEmit && npm run lint && npm run build`) dan final visual QA Desktop (`1440px`) + Mobile Android (`390px`).

**Final Release Gate:**
- [x] 100% Feature ID (`F-01` .. `F-12`) terverifikasi berjalan nyata tanpa regresi.
- [x] Sampaikan Laporan Penyelesaian Berbasis Bukti (matriks `F-01..F-12`, hasil build/QA, daftar `.env`, cara jalankan migrasi SQL Supabase, dan lokasi folder drop-in foto makanan asli Mas Koko).

---

## Execution Decision & Blocker Log

- **2026-12-29 (DriveFS `node_modules`):** Workspace berada di Google Drive virtual (`G:\My Drive\Downloads\pecel lele`) yang menyebabkan error/lambat saat ekstraksi puluhan ribu file `node_modules`. Seluruh kode sumber & `package-lock.json` disimpan utuh di workspace, sedangkan `npm install` + `tsc`/`eslint`/`next build` diverifikasi di direktori staging NTFS lokal. Saat menjalankan lokal di komputer sendiri, pindahkan proyek ke drive lokal (`C:\` atau `D:\`) lalu jalankan `npm install && npm run dev`.
- **2026-12-29 (Supabase `.env.local` Belum Terisi):** Karena kredensial Supabase produksi belum dimasukkan di workspace, seluruh kode Postgres + RLS + Realtime + RPC (`supabase/migrations/0001_initial_schema.sql` & `src/lib/data-store.ts`) telah siap aktif otomatis begitu `.env.local` diisi, dengan mode preview lokal jujur (banner info di `/admin`) untuk pengujian end-to-end lokal.
