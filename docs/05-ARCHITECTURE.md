# 05 — Technical Architecture, Tooling & Code Standards: Pecel Lele Sido Mampir Mas Koko

---

## 1. Locked Tech Stack & Rationale

| Layer | Locked Choice | Why Chosen |
| :--- | :--- | :--- |
| Framework / Runtime | `Next.js 16 (App Router)` + `React 19` + `Node.js 22 LTS` | 1 codebase untuk Web Publik SEO-friendly, Self-Order QR Meja, PWA Installable, dan Panel Admin/Dapur; dukungan API Routes & Server Components matang |
| Language | `TypeScript (strict: true)` | Mencegah bug perhitungan Rupiah/poin dan memperjelas kontrak data untuk AI coding agent |
| Styling & UI Primitives | `Tailwind CSS v4` (`@theme` CSS-first) + `lucide-react` + `sonner` | Performa tinggi, token desain terpusat dari `docs/03-DESIGN.md`, ikon konsisten, dan notifikasi toast ringan di HP Android |
| Database, Auth, Realtime & Storage | `Supabase (Postgres + Auth + Realtime + Storage)` | Gratis di Free Tier untuk skala UMKM, mendukung **Supabase Realtime** agar pesanan QR meja langsung masuk ke HP Admin & HP Ibu < 2 detik, plus Storage untuk upload foto menu asli & QRIS warung |
| PWA (Aplikasi HP Android/iOS) | Native Next.js `src/app/manifest.ts` + Custom Service Worker (`public/sw.js`) | Ringan tanpa konflik bundler Webpack/Turbopack di Next.js 16; langsung muncul tombol "Install Aplikasi" di Chrome Android & Safari iOS |
| Barcode / QR System | `qrcode.react` (generate) + `html5-qrcode` (camera scanner) | Ringan, berjalan mulus di kamera HP Android/iOS (HTTPS), mendukung scan QR Member, QR/Barcode Klaim Hadiah, dan cetak QR Meja |
| Validation & Formatting | `zod` + native `Intl.NumberFormat('id-ID')` | Validasi ketat sisi server untuk nomor HP `628...`, nominal Rupiah integer, dan payload API |
| Hosting / Deployment | `Vercel (Hobby Free)` + `Supabase (Free Tier)` | Biaya awal Rp 0, otomatis HTTPS (wajib agar PWA install & kamera QR scanner HP Admin aktif) |

*(Alternatif yang sempat dipertimbangkan: `Next.js + Prisma ORM + Neon Postgres + Better Auth` — tidak dipilih karena membutuhkan layanan terpisah untuk Realtime pesanan meja ke HP Ibu dan upload Storage foto menu.)*

---

## 2. Daftar Tools, Runtime & Dependencies Wajib Diunduh/Diinstal (Anti-Bingung AI Agent)

> **Instruksi untuk AI Coding Agent (Sesi 2):** Periksa prasyarat sistem terlebih dulu, lalu jalankan perintah instalasi di bawah secara berurutan. Jangan memasang library UI tambahan yang bertabrakan (seperti Material UI, Chakra UI, atau Bootstrap).

### A. Prasyarat Sistem (Cek Sebelum Mulai)
```powershell
node -v   # Wajib >= v20.9.0 (disarankan Node.js v22 LTS)
npm -v    # Wajib >= v10.x
git -v    # Opsional, disarankan untuk version control
```
- Jika `node` belum terpasang di mesin pengguna, hentikan proses dan instruksikan pengguna mengunduh **Node.js LTS** dari `https://nodejs.org/`.

### B. Inisialisasi Proyek Next.js 16 + TypeScript + Tailwind CSS v4
*(Jalankan di root folder proyek — jika folder sudah berisi `AGENTS.md` dan `docs/`, inisialisasi ke subfolder sementara lalu pindahkan file scaffold ke root agar `AGENTS.md` dan `docs/` tidak terhapus!)*:
```powershell
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
```
*(Catatan: Jika `create-next-app` menolak karena folder tidak kosong akibat keberadaan `AGENTS.md` & `docs/`, buat di folder sementara `_scaffold`, pindahkan seluruh isi `_scaffold` ke root proyek tanpa menimpa `AGENTS.md` & `docs/`, lalu hapus `_scaffold`.)*

### C. Instalasi Paket Produksi Wajib (1 Perintah Sekaligus)
```powershell
npm install @supabase/supabase-js @supabase/ssr zod lucide-react qrcode.react html5-qrcode sonner clsx tailwind-merge
```

### D. Instalasi Paket Pengembangan & QA (Opsional untuk Browser QA)
```powershell
npm install -D @types/node supabase
# Untuk visual QA otomatis 1440px & 390px via Playwright (jika belum terpasang):
npx playwright install chromium
```

### E. Ringkasan Peran Setiap Package (Jangan Diganti Tanpa Alasan)
| Package | Fungsi Spesifik di Proyek |
| :--- | :--- |
| `@supabase/supabase-js`, `@supabase/ssr` | Client & Server Supabase (DB query, Auth staf, Realtime `orders`, Storage upload foto) |
| `zod` | Validasi seluruh request API & form (member No. HP, order meja, tambah poin, klaim hadiah) |
| `lucide-react` | Satu-satunya pustaka ikon UI (garis konsisten `strokeWidth={1.75}`) |
| `qrcode.react` | Render `QRCodeSVG` tajam untuk Kartu Member (`SMK-XXXX`), Voucher Klaim (`MK-XXXX`), & Cetak QR Meja |
| `html5-qrcode` | Akses kamera belakang HP Admin/Kasir untuk scan QR Member & Barcode/QR Konfirmasi Klaim |
| `sonner` | Toast notifikasi bersih berbahasa Indonesia di posisi `top-center` |
| `clsx`, `tailwind-merge` | Helper penggabungan class Tailwind `cn()` di `src/lib/utils.ts` |

---

## 3. Project Folder Structure

```text
pecel-lele-sido-mampir/
├── AGENTS.md
├── docs/
│   ├── 01-PRD.md .. 09-INTEGRATIONS-LOCAL.md
│   └── mockups/
│       └── 01-hero.png .. 06-app-kasir-panel.png
├── supabase/
│   └── migrations/
│       └── 0001_initial_schema.sql   # Tabel, index, RLS policies, RPC atomik, seed menu & hadiah
├── public/
│   ├── sw.js                         # Service worker PWA ringan (offline shell)
│   ├── icons/                        # icon-192.png, icon-512.png, apple-touch-icon.png
│   └── images/
│       ├── hero-pecel-lele.jpg       # Slot drop-in foto asli hero milik Mas Koko
│       ├── qris-warung.png           # Slot drop-in gambar QRIS statis warung
│       └── menu/                     # Slot drop-in foto asli 20 menu (fallback rapi jika belum diisi)
├── src/
│   ├── app/
│   │   ├── globals.css               # Token warna & font dari docs/03-DESIGN.md
│   │   ├── layout.tsx                # Font Bricolage Grotesque + Plus Jakarta Sans + JetBrains Mono + PWA register
│   │   ├── manifest.ts               # Web App Manifest (installable Android/iOS)
│   │   ├── sitemap.ts                # SEO sitemap publik
│   │   ├── robots.ts                 # Disallow /admin dan /api
│   │   ├── not-found.tsx             # 404 berbahasa Indonesia
│   │   ├── error.tsx                 # Error boundary ramah
│   │   ├── page.tsx                  # Beranda Publik (Hero + Menu + Poin + Lokasi)
│   │   ├── pesan/page.tsx            # Self-Order QR Meja (?meja=01) & Bungkus
│   │   ├── member/
│   │   │   ├── masuk/page.tsx        # Daftar/Masuk 10 detik (Nomor HP + Nama)
│   │   │   ├── page.tsx              # Kartu Member QR, Saldo Besar Android, Riwayat
│   │   │   └── tukar/page.tsx        # Katalog Tukar Poin & Voucher Barcode/QR
│   │   ├── admin/
│   │   │   ├── login/page.tsx        # Login Staf (Admin Mas Koko & Dapur HP Ibu)
│   │   │   ├── layout.tsx            # Guard Auth Staf + Sidebar Desktop / Bottom Bar HP
│   │   │   ├── page.tsx              # Panel Kasir: Scan QR Member, Tambah Poin, Validasi Klaim
│   │   │   ├── pesanan/page.tsx      # Monitor Pesanan Masuk Realtime + Bel Suara (Admin & Dapur/Ibu)
│   │   │   ├── menu/page.tsx         # CRUD Menu, Harga, Stok & Upload Foto Asli / QRIS
│   │   │   ├── aturan-poin/page.tsx  # Atur Rasio Poin, Bonus QRIS & Katalog Hadiah
│   │   │   └── qr-meja/page.tsx      # Generator & Print QR Code Meja 01–20
│   │   └── api/
│   │       ├── member/auth/route.ts       # POST daftar/masuk No. HP + Nama -> set signed HttpOnly cookie
│   │       ├── member/logout/route.ts     # POST hapus cookie sesi member
│   │       ├── member/me/route.ts         # GET saldo, QR payload, riwayat, voucher aktif
│   │       ├── member/claims/route.ts     # POST buat voucher klaim (10 menit) | DELETE batal klaim
│   │       ├── orders/route.ts            # POST buat pesanan QR Meja/Bungkus | GET status pesanan aktif
│   │       ├── admin/orders/[id]/route.ts # PATCH ubah status (Dimasak/Diantar/Lunas + auto poin)
│   │       ├── admin/points/earn/route.ts # POST catat transaksi QRIS/Tunai & tambah poin atomik
│   │       ├── admin/claims/verify/route.ts # GET cek kode klaim | POST konfirmasi potong poin / tolak
│   │       ├── admin/menus/route.ts       # CRUD menu & upload foto
│   │       └── admin/settings/route.ts    # Update aturan poin, bonus QRIS, katalog hadiah
│   ├── components/
│   │   ├── ui/                       # BrandLogo, Button, MenuImage (drop-in fallback), MobileBottomNav, PwaInstallButton
│   │   ├── public/                   # HeroSection, MenuCatalog, PointsGuideSection, LocationFooter
│   │   ├── order/                    # SelfOrderView, CartDrawer, QrisPaymentModal, ActiveOrderTracker
│   │   ├── member/                   # MemberQrCard, MobilePointsBanner, RewardCatalog, ClaimVoucherTicket
│   │   └── admin/                    # QrScannerModal, EarnPointsPanel, RedemptionQueuePanel, RealtimeOrdersBoard
│   └── lib/
│       ├── supabase/                 # client.ts, server.ts, admin.ts (service role server-only)
│       ├── member-session.ts         # HMAC-SHA256 signed HttpOnly cookie helper (tanpa email/password)
│       ├── format.ts                 # formatRupiah, normalizePhoneID, formatWIB, isWarungOpenWIB
│       ├── points.ts                 # calculateEarnedPoints (pure function, shared preview & server)
│       ├── sound.ts                  # Web Audio API generator bunyi bel ding pesanan baru (zero external MP3)
│       ├── validators.ts             # Semua skema Zod
│       └── seed-data.ts              # Data master 20 menu & 10 hadiah fallback saat offline/demo awal
└── .env.example
```

---

## 4. Clean Code & Engineering Conventions

- **Separation of Concerns:** UI hanya merender state; seluruh logika database, perhitungan poin, dan verifikasi sesi staf/member ditaruh di `src/lib/` dan API Route Handlers.
- **Strict TypeScript & Zod:** Nol `any`, nol `@ts-ignore`. Semua input POST/PATCH divalidasi dengan `zod` sebelum menyentuh database.
- **Atomic Financial & Point Integrity:** Perhitungan poin (`floor(amount_idr / point_unit_idr) + bonus`) dan pemotongan poin klaim WAJIB dijalankan di sisi server melalui **Postgres RPC Transaction** (`supabase/migrations/0001_initial_schema.sql`), bukan sekadar `UPDATE` terpisah dari browser.
- **Graceful Local Photo Drop-In:** Komponen `MenuImage` menerima `imageUrl` (dari Supabase Storage) atau `localSlug` (`/images/menu/<slug>.jpg`); jika foto asli belum ditaruh pemilik, tampilkan visual hangat dengan nama menu & kategori yang rapi (nol ikon gambar rusak `alt`!).

---

## 5. Environment Variables (`.env.example`)

| Variable | Scope | Purpose | Required in Local Dev? |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SITE_URL` | Public | Base URL aplikasi untuk cetak QR Meja & OpenGraph (cth: `http://localhost:3000` atau domain Vercel) | Ya (default `http://localhost:3000`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | URL proyek Supabase | Ya (untuk fitur DB & Realtime penuh) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Anon public key Supabase (aman untuk browser + RLS) | Ya (untuk fitur DB & Realtime penuh) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server Only | Kunci server eksklusif untuk API Member Cookie & operasi admin terverifikasi (JANGAN pernah pakai prefix `NEXT_PUBLIC_`) | Ya (untuk mutasi server) |
| `MEMBER_SESSION_SECRET` | Server Only | String acak min. 32 karakter untuk menandatangani cookie sesi Member (HMAC-SHA256) | Ya |
| `NEXT_PUBLIC_WARUNG_WA_NUMBER` | Public | Nomor WhatsApp resmi warung format `628xxxxxxxxxx` untuk tombol Chat WA & backup struk | Opsional (isi nomor asli pemilik sebelum rilis) |
| `NEXT_PUBLIC_WARUNG_MAPS_URL` | Public | Tautan Google Maps langsung ke lokasi Jl. Raya Luragung - Kuningan, Margasari | Opsional (fallback query Google Maps alamat lengkap) |

---

## 6. Verification Commands

- **Install:** `npm install`
- **Dev Server:** `npm run dev`
- **Typecheck & Lint:** `npx tsc --noEmit && npm run lint`
- **Production Build:** `npm run build`
- **Database Migration (Supabase CLI):** `npx supabase db push` *(atau salin isi `supabase/migrations/0001_initial_schema.sql` ke Supabase SQL Editor)*
