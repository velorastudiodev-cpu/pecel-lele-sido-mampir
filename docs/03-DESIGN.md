# 03 — Design System & Visual Source of Truth: Pecel Lele Sido Mampir Mas Koko

> **Authoritative Contract:** Seluruh implementasi UI WAJIB mengikuti dokumen ini dan 6 mockup Nano Banana yang telah disetujui pemilik di `docs/mockups/*.png`. Dilarang mengganti palet, font, atau komposisi ini dengan template generik.

---

## 1. Art Direction & Surface Mode

- **Core Visual Concept (Subject-Born):** *"Hangat Dapur Uleg & Kebersamaan Keluarga"* — estetika kuliner Nusantara modern yang hangat, jujur, bersih, dan menggugah selera. Terinspirasi dari kertas makan bersih (`#FAF6EF`), sambal terasi merah segar (`#C4361D`), daun kemangi lalapan (`#266341`), kunyit gorengan renyah (`#C88A1E`), dan cobek batu arang gelap (`#1F1814`).
- **Interface Classification:** `Hybrid` — **Marketing / Katalog Publik** (ekspresif, foto makanan menjadi bintang utama, napas lega) + **App Screens Member & Kasir/Admin** (permukaan tenang, batas tipis rapi, angka poin & harga sangat mudah dipindai, nol dekorasi berlebihan) yang berbagi 1 sistem warna dan tipografi.
- **Mobile / Android Simplification Directive (Mandat Pemilik):**
  - Pada layar HP Android (`360px–430px`), antarmuka harus terasa **jauh lebih simpel dan lugas** daripada desktop.
  - **Menu tetap menjadi spotlight utama** (kartu menu besar, foto menggugah selera, tombol `+ Tambah` ramah jempol).
  - **Sistem Poin & Saldo diperjelas secara mencolok** melalui **Kartu/Banner Poin Ringkas yang tegas** tepat di atas area menu dan tab khusus `Poin & QR` di Bottom Navigation Android — bukan pemberitahuan kecil yang mudah terlewat.

---

## 2. Color Tokens (60-30-10 Architecture)

Definisikan seluruh token ini terpusat di `src/app/globals.css` (`@theme` Tailwind v4 + CSS custom properties):

| Semantic Token | CSS Variable | Hex | Role & Usage Rule |
| :--- | :--- | :--- | :--- |
| Ground (Primary Canvas) | `--color-bg` | `#FAF6EF` | ~60% — Kanvas utama halaman publik, member app, dan workspace kasir |
| Surface (Elevated White) | `--color-surface` | `#FFFFFF` | ~25% — Kartu menu, panel saldo, tiket voucher klaim, panel kasir |
| Secondary Warm Band | `--color-surface-warm` | `#F2E9DB` | ~5% — Band langkah poin, strip tambahan satuan, latar pill netral |
| Deep Charcoal Surface | `--color-charcoal` | `#1F1814` | Kartu Member Digital VIP, sidebar staf Admin/Kasir, footer lokasi |
| Primary Ink | `--color-ink` | `#1F1814` | Heading & teks utama (kontras `> 14:1` di atas `#FAF6EF`) |
| Muted Ink | `--color-ink-muted` | `#64584E` | Subjudul, deskripsi menu, timestamp riwayat (kontras `> 6.2:1`) |
| Primary Accent (Sambal Red) | `--color-accent` | `#C4361D` | ~8% — Primary CTA (`Lihat Menu`, `Tukar Poin`, `Install App`), harga utama, tab aktif |
| Accent Hover | `--color-accent-hover` | `#A42B16` | Hover/active state untuk tombol `#C4361D` |
| Accent Contrast Ink | `--color-accent-ink` | `#FFFFFF` | Teks/ikon di atas tombol aksen merah atau hijau |
| Fresh Accent (Kemangi Green) | `--color-success` | `#266341` | Status warung Buka, tombol konfirmasi Kasir, badge `+Poin` & `QRIS Bonus` (tint: `#E6F2EB`) |
| Loyalty Accent (Kunyit Gold) | `--color-gold` | `#C88A1E` | Ikon/badge Saldo Poin, progress bar hadiah, label `Favorit`/`Spesial` (tint: `#FDF4E2`) |
| Subtle Border | `--color-border` | `#E8DFD1` | Garis pemisah tipis `1px` dan border kartu (dilarang memakai kotak bayangan tebal) |
| Semantic Warn / Error | `--color-warn` / `--color-error` | `#B45309` / `#B91C1C` | Timer voucher mendekati habis, validasi form error, penolakan klaim |

---

## 3. Typography System

Muat kedua font lewat `next/font/google` (`display: 'swap'`) di `src/app/layout.tsx`:

- **Display / Heading Font:** `Bricolage Grotesque` *(weights: `600`, `700`, `800`)* — hangat, berkarakter kuliner autentik, tegas dibaca di layar HP maupun desktop.
- **Body / UI Font:** `Plus Jakarta Sans` *(weights: `400`, `500`, `600`, `700`)* — super jernih untuk bahasa Indonesia; aktifkan `font-variant-numeric: tabular-nums` pada seluruh nominal `Rp` dan angka `Poin`.
- **Mono Font (Kode Klaim & ID Member):** `JetBrains Mono` *(weight: `600`, `700`)* khusus untuk kode `MK-4829` dan `SMK-0482`.

| Level | Desktop Size / Line-Height | Mobile (`390px`) Size / Line-Height | Weight & Tracking |
| :--- | :--- | :--- | :--- |
| Display / H1 | `56px / 1.08` (`3.5rem`) | `34px / 1.12` (`2.125rem`) | `Bricolage Grotesque` `800`, `-0.025em` |
| Section H2 | `34px / 1.18` (`2.125rem`) | `24px / 1.22` (`1.5rem`) | `Bricolage Grotesque` `700`, `-0.02em` |
| Card / Panel H3 | `20px / 1.3` (`1.25rem`) | `18px / 1.3` (`1.125rem`) | `Bricolage Grotesque` `700`, `-0.01em` |
| Body | `16px / 1.6` (`1rem`) | `15px / 1.55` (`0.9375rem`) | `Plus Jakarta Sans` `400–500` |
| Price & Point Highlight | `18px–36px / 1.1` | `17px–28px / 1.1` | `Plus Jakarta Sans` `700`, `tabular-nums` |
| Small / Meta | `13px–14px / 1.45` | `13px / 1.45` | `Plus Jakarta Sans` `500` *(jangan lebih kecil dari 12px di HP)* |

---

## 4. Layout Grid, Spacing, Radius & Motion Rules

- **Container Max Width:** `1280px` (`max-w-7xl mx-auto px-4 sm:px-6 lg:px-10`) untuk Halaman Publik; `1120px` untuk Member App; `1360px` (dengan sidebar `240px`) untuk Panel Admin/Kasir.
- **Vertical Section Rhythm:** Jarak antar-section `py-14 lg:py-20` pada halaman publik; jarak antar-panel `gap-5 lg:gap-6` pada layar aplikasi.
- **Border Radius & Elevation:**
  - Kartu/Panel utama: `rounded-2xl` (`16px`), Kartu Member & Foto Hero: `rounded-3xl` (`24px`), Tombol: `rounded-xl` (`12px`), Filter/Badge: `rounded-full`.
  - Elevasi super halus: gunakan border `1px solid #E8DFD1` dan shadow lembut hanya saat hover/sticky (`shadow-[0_2px_12px_rgba(31,24,20,0.05)]`).
- **Touch Target & Mobile Android Ergonomics:**
  - Semua tombol interaktif & tab navigasi bawah minimal tinggi `44px–48px`.
  - Pada mobile (`< 768px`), tampilkan **Sticky Bottom Navigation Bar** (`bg-[#FFFFFF] border-t border-[#E8DFD1] h-16`) berisi 4 menu lugas: `Menu`, `Pesan` (dengan badge jumlah keranjang), `Poin & QR` (highlight emas/merah jika poin cukup tukar), dan `Akun`.
- **Motion & Micro-Interactions:** Transisi cepat dan renyah (`150ms–220ms ease-out`) untuk pindah tab, buka laci keranjang, dan status toast; hormati `prefers-reduced-motion: reduce`.

---

## 5. Approved Nano Banana Mockup-to-Code Map

> AI coding agent WAJIB membuka setiap file PNG di bawah dengan `read_file` tepat sebelum mengoding bagian/layarnya.

| Mockup File | Target Route / Section | Composition & Key Visual Details | Mobile (`390px`) Adaptation |
| :--- | :--- | :--- | :--- |
| `docs/mockups/01-hero.png` | `/` — Hero Section | Split asimetris lega: kiri status buka hijau, H1 `Bricolage Grotesque`, subjudul, 2 CTA (`Lihat Menu & Harga` merah + `Daftar Member Poin` putih), strip 3 fakta nyata dipisah garis tipis; kanan 1 foto makanan Pecel Lele + Ayam + Nasi Uduk + Cobek Sambal **bersih 100% tanpa kartu menumpuk** | Stack 1 kolom ringkas: Header simpel (`Sido Mampir` + tombol `Install`), foto makanan `16:10` bersih di atas atau tepat setelah H1 ringkas, CTA penuh lebar (`w-full`), diikuti **Mobile Points Spotlight Card** yang jelas |
| `docs/mockups/02-menu-katalog.png` | `/` (`#menu`) & `/pesan` — Katalog Menu | Header judul + pill filter kategori horizontal (`Semua` merah aktif), grid 3x2 kartu putih bersih (foto 16:10 di atas, tag emas `Favorit`/`Spesial`, harga merah + catatan lauk saja), strip `Tambahan Satuan` hangat `#F2E9DB` di bawah | Filter kategori horizontal scroll mulus; daftar menu 1 kolom atau 2 kolom lega dengan tombol `+ Pesan` besar ramah jempol; bar keranjang mengambang (`Lihat Keranjang · Rp XX.000`) tepat di atas Bottom Nav |
| `docs/mockups/03-cara-poin-qris.png` | `/` — Alur Poin, Menu Hadiah & Footer Lokasi | Band `#F2E9DB` berisi 3 langkah bernomor editorial merah besar `01` `02` `03` (tanpa kotak ikon generik); band `#FAF6EF` tangga 6 kartu hadiah dengan pill emas `10–100 Poin`; bar footer gelap `#1F1814` berisi alamat Margasari Luragung, jam buka hijau, tombol `Chat WhatsApp` hijau & `Buka Google Maps` outline | 3 langkah tersusun vertikal bersih; kartu hadiah 2 kolom rapi dengan angka Poin besar & jelas; footer lokasi menumpuk tombol `Chat WhatsApp` & `Buka Google Maps` selebar layar |
| `docs/mockups/04-app-member-home.png` | `/member` — Kartu Member Digital & Saldo | Header app 4 tab; kiri Kartu Member Digital gelap `#1F1814` berisi nama, No. HP, ID `SMK-XXXX`, dan QR Code putih kontras tinggi; kanan 2 panel putih: `Saldo & Progres Hadiah` (`48 Poin` besar + bar emas + tombol `Tukar Poin Sekarang`) dan `Riwayat Poin Terakhir` | Di Android, tampilkan **Ringkasan Saldo Poin & Progres BESAR paling atas** + tombol `Tukar Poin`, disusul **Kartu QR Member** siap tunjuk ke Mas Koko (mode cerah maksimal mudah discan), lalu riwayat poin |
| `docs/mockups/05-app-tukar-poin.png` | `/member/tukar` — Katalog Hadiah & Voucher Barcode/QR | Split 2 kolom: kiri grid kartu menu hadiah dengan indikator `Bisa Ditukar` vs terkunci `Kurang X Poin` (kartu aktif berbingkai merah `#C4361D`); kanan tiket voucher putih bertakik dengan garis putus-putus, QR/Barcode besar, kode `MK-XXXX`, countdown timer amber, instruksi tunjukkan ke Mas Koko, dan tombol `Batalkan Klaim` | Grid hadiah 1 kolom bersih dengan badge poin besar; saat pelanggan klik `Tukar`, tiket **Voucher Barcode/QR** terbuka penuh sebagai fokus utama layar HP (mudah diarahkan ke kamera HP Admin Mas Koko) |
| `docs/mockups/06-app-kasir-panel.png` | `/admin` — Panel Kasir, Scan QR & Monitor Pesanan | Sidebar gelap `#1F1814` (`Scan & Kasir`, `Pesanan Masuk`, `Validasi Tukar`, `Kelola Menu`, `QR Meja`, `Aturan Poin`); area kerja 2 kolom: kiri tambah poin belanja (`Buka Kamera Scan QR`, cari No. HP, preset nominal, toggle `QRIS Warung +1 Bonus` / `Tunai`, preview poin emas, CTA hijau); kanan antrean tiket tukar tatap muka (`Serahkan Menu & Potong Poin` / `Tolak`) | Di HP Admin & HP Ibu, sidebar berubah menjadi **Mobile Bottom Tabs** cepat (`Pesanan`, `Scan QR`, `Tukar`, `Menu`), tombol `Buka Kamera Scan QR` besar di puncak layar, dan tab `Pesanan` menampilkan kartu pesanan meja masuk realtime secara jelas dengan tombol status 1 ketuk |

---

## 6. Shared Component Rules (Secondary Screens)

Layar sekunder (`/member/masuk`, `/pesan` keranjang & QRIS warung, `/admin/pesanan`, `/admin/menu`, `/admin/qr-meja`, `/admin/aturan-poin`) mewarisi 100% token di Bagian 2–4:
- **Modal / Sheet:** Gunakan drawer bawah (`bottom sheet`) pada mobile `390px` dan dialog tengah terpusat pada desktop (`bg-[#FFFFFF] border border-[#E8DFD1] rounded-2xl`).
- **Toast Feedback (`sonner`):** Posisi `top-center` pada mobile agar tidak tertimpa Bottom Navigation Bar.
- **Kartu Pesanan Masuk Dapur (`/admin/pesanan`):** Border kiri tebal `4px` sesuai status: `#C4361D` untuk `Baru Masuk` (berkedip lembut 3x + bunyi ding), `#C88A1E` untuk `Sedang Dimasak`, `#266341` untuk `Siap Antar / Lunas`.

---

## 7. Hard Anti-Slop Blacklist (Zero Exceptions)

- NO purple, blue, indigo, or neon AI gradients and NO floating abstract blobs.
- NO cards-inside-cards-inside-cards or heavy drop-shadow box spam.
- NO floating badge/card overlapping the Hero food photograph (`01-hero.png` sudah bersih sesuai revisi pemilik).
- NO generic 3-column icon-in-tinted-square feature grids.
- NO tiny unreadable point notices (`< 13px`) hidden at the bottom on Android mobile screens.
- NO unstyled raw UI-kit defaults — seluruh komponen dialog/tabs/input wajib memakai token `#FAF6EF`, `#1F1814`, `#C4361D`, `#266341`, `#C88A1E`, dan `#E8DFD1`.
