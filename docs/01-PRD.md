# 01 — Product Requirements Document (PRD): Pecel Lele Sido Mampir Mas Koko

- **Project Profile:** `hybrid-saas` (`Greenfield`)
- **Primary Language:** `Bahasa Indonesia (id-ID)`
- **Target Launch Scope:** MVP v1.0 (Web App Publik + PWA Installable + Self-Order QR Meja + Member Poin + Panel Admin/Kasir & HP Dapur/Ibu)

---

## 1. Problem Statement & Product Vision

- **Core Problem:** Pelanggan warung pecel lele tradisional sering harus menunggu pelayan mencatat pesanan saat jam ramai sore–malam, belum memiliki informasi harga menu yang jelas di HP, dan tidak memiliki alasan terukur untuk kembali makan secara rutin. Di sisi lain, sistem loyalty konvensional yang mewajibkan login Google/email/password terlalu rumit untuk pelanggan di area desa (Luragung, Kuningan), sementara pemilik warung membutuhkan pencatatan poin dan validasi penukaran hadiah yang sepenuhnya terkendali di tangan Admin tanpa biaya potongan payment gateway tambahan.
- **Product Vision:** Membangun web app sekaligus aplikasi **PWA (installable ke layar utama Android/iOS)** untuk **Pecel Lele Sido Mampir Mas Koko** yang menggabungkan katalog menu visual menggugah selera, **pemesanan mandiri lewat scan QR Meja ala self-order** yang langsung masuk realtime ke HP Admin dan HP Ibu (Dapur), serta **sistem loyalty poin tanpa ribet (daftar cukup Nomor HP + Nama)** yang dapat ditukarkan langsung menjadi menu gratis secara tatap muka lewat scan barcode/QR konfirmasi oleh Admin.
- **Primary Success Goal:**
  1. Pelanggan yang duduk di meja dapat scan QR meja, melihat menu lengkap beserta harga, dan mengirim pesanan ke HP Admin/Ibu dalam **< 45 detik**.
  2. Pelanggan desa dapat mendaftar member hanya dengan **Nomor HP + Nama dalam < 15 detik**, langsung melihat saldo poin secara jelas di layar Android, dan menukarkan poin secara tatap muka di warung dengan validasi 100% di tangan Admin.
  3. Pemilik usaha dapat mengelola menu, mengunggah foto makanan asli, mencetak QR meja, mencatat poin belanja QRIS/tunai, dan memvalidasi penukaran hadiah dari satu aplikasi tanpa biaya langganan software POS.

---

## 2. Target Audience & User Roles

| Role / Persona | Who They Are | Core Goal | Key Frustration Solved |
| :--- | :--- | :--- | :--- |
| `Tamu / Pelanggan Walk-in` | Warga Margasari, Luragung, Kuningan, pengendara Jl. Raya Luragung–Kuningan, & keluarga yang datang makan sore–malam (15.30–22.00 WIB) | Melihat daftar menu & harga jelas, scan QR di meja untuk langsung pesan, bayar tunai/QRIS, lalu tinggal duduk menunggu pesanan diantar | Tidak perlu antre memanggil pelayan saat jam ramai; tahu harga pasti sebelum pesan |
| `Member Poin` | Pelanggan tetap (pekerja, keluarga, anak muda desa) yang ingin mengumpulkan poin dari setiap pembelian QRIS atau tunai | Daftar super cepat tanpa email/password, melihat saldo poin dengan jelas di HP Android, dan menukar poin menjadi minuman/lauk/paket gratis secara tatap muka | Tidak ribet lupa password atau login Google; tahu persis kurang berapa poin untuk dapat menu gratis |
| `Admin / Kasir Utama (Pemilik — Mas Koko)` | Pemilik warung pengelola utama sistem pada HP/tablet kasir | Menerima pesanan meja secara realtime, mencatat poin pelanggan (scan QR member / cari No. HP), men-scan barcode/QR klaim hadiah untuk konfirmasi tunggal sebelum memberi tahu Ibu/Ayah untuk memasak, serta mengatur menu, harga, aturan poin & QR meja | Kontrol penuh keamanan poin (anti-curang); tidak ada biaya fee gateway; bisa edit harga & stok kapan saja |
| `Staf Dapur (HP Ibu / Ayah)` | Orang tua/tim dapur di warung yang menyiapkan masakan | Langsung melihat pesanan meja/bungkus yang masuk di HP dengan notifikasi suara yang jelas dan menandai status `Dimasak` / `Siap Antar` | Tidak bingung membaca coretan kertas; pesanan meja langsung terbaca rapi (termasuk pilihan Paha/Dada & Nasi Uduk/Putih) |

---

## 3. Ringkasan Skema Menu, Poin & Penukaran Tatap Muka

### A. Aturan Perolehan Poin (Default — Dapat Diubah di Panel Admin)
- **Rasio Dasar:** Setiap total belanja **Rp 5.000 = 1 Poin** (pembulatan ke bawah per transaksi; berlaku untuk pembayaran **QRIS Warung** maupun **Tunai**).
  - Contoh: Paket Pecel Lele + Nasi (`Rp 20.000`) = **4 Poin**.
  - Contoh: Paket Pecel Ayam (`Rp 23.000`) + Es Teh Manis (`Rp 4.000`) = `Rp 27.000` = **5 Poin**.
  - Contoh: Makan keluarga (`Rp 100.000`) = **20 Poin**.
- **Bonus Pembayaran QRIS (Toggle On/Off di Admin, Default Aktif):** Tambahan **+1 Poin ekstra** untuk transaksi yang dibayar lewat **QRIS Statis Warung** dengan minimal belanja `Rp 20.000`.

### B. Katalog Menu yang Dapat Ditukar Poin Secara Tatap Muka
*(Dirancang menjaga effective cashback sehat ~6%–8% untuk margin UMKM kuliner; seluruh item dan nominal poin dapat diubah Admin lewat Panel `Aturan Poin`)*:

| Poin Dibutuhkan | Menu Hadiah Penukaran Tatap Muka | Nilai Menu Asli | Estimasi Total Belanja |
| :---: | :--- | :---: | :---: |
| **10 Poin** | Gratis **Es Teh Manis** | Rp 4.000 | Rp 50.000 |
| **10 Poin** | Gratis **2 Tahu + 2 Tempe Goreng** | Rp 4.000 | Rp 50.000 |
| **15 Poin** | Gratis **Es Jeruk** | Rp 5.000 | Rp 75.000 |
| **15 Poin** | Gratis **Nasi Uduk / Nasi Putih** | Rp 5.000 | Rp 75.000 |
| **20 Poin** | Gratis **Kepala Bebek Goreng** | Rp 6.000 | Rp 100.000 |
| **20 Poin** | Gratis **Ati Ampela + Es Teh Manis** | Rp 7.000 | Rp 100.000 |
| **45 Poin** | Gratis **Lauk Pecel Lele + Sambal & Lalapan** | Rp 15.000 | Rp 225.000 |
| **60 Poin** | Gratis **Paket Pecel Lele + Nasi Uduk / Putih** | Rp 20.000 | Rp 300.000 |
| **70 Poin** | Gratis **Paket Pecel Ayam (Paha/Dada) + Nasi Uduk / Putih** | Rp 23.000 | Rp 350.000 |
| **100 Poin** | Gratis **Paket Bebek Goreng + Nasi Uduk / Putih** | Rp 33.000 | Rp 500.000 |

### C. Aturan Penukaran Barcode/QR (Kontrol Penuh di Admin)
1. Pelanggan memilih menu hadiah yang poinnya mencukupi di halaman **Tukar Poin** → sistem menerbitkan **Voucher Klaim Aktif** (berlaku 10 menit) yang menampilkan **Barcode/QR Konfirmasi** dan kode singkat cadangan (`MK-XXXX`).
2. **Poin belum terpotong** saat voucher baru dibuat.
3. Pelanggan menunjukkan layar Barcode/QR tersebut langsung kepada **Admin (Mas Koko)** secara tatap muka.
4. **Admin men-scan Barcode/QR** di Panel Admin (atau mengetik kode `MK-XXXX`) → layar Admin menampilkan nama member, menu hadiah yang diminta, dan kecukupan saldo poin.
5. Hanya setelah **Admin menekan tombol "Valid & Potong Poin"**, saldo poin pelanggan terpotong secara atomik di database, voucher berubah status menjadi `completed`, dan Admin menyampaikan pesanan hadiah tersebut secara langsung kepada Ibu/Ayah di dapur untuk segera dimasakkan.

---

## 4. Core Feature Matrix (Traceable Feature IDs)

> Setiap `F-xx` di bawah WAJIB dipetakan 1:1 ke task di `docs/06-EXECUTION-PLAN.md` dan lulus verifikasi sebelum proyek dinyatakan selesai.

| Feature ID | Feature Name | Priority | User Value & Functional Summary | Testable Acceptance Criteria |
| :--- | :--- | :--- | :--- | :--- |
| `F-01` | Beranda Publik & Profil Warung | P0 (Must) | Menampilkan Hero bersih (`docs/mockups/01-hero.png`), keunggulan khas (sambal uleg dadakan, lele juara, nasi uduk ternikmat, tempat luas keluarga), jam buka otomatis (`15.30–22.00 WIB`), alamat Margasari Luragung, tombol Google Maps & WhatsApp | Render identik dengan `01-hero.png` & `03-cara-poin-qris.png`; indikator status Buka/Tutup akurat sesuai jam `Asia/Jakarta`; tombol Maps & WA membuka tautan valid; nol teks placeholder |
| `F-02` | Katalog Menu Interaktif & Filter Kategori | P0 (Must) | Menampilkan seluruh menu asli beserta harga Rp (Paket Nasi, Lauk Saja, Tambahan & Jeroan, Minuman, Tambahan Satuan), filter kategori instan, pencarian ringan, dan indikator sambal/lalapan | Seluruh menu asli dari `docs/02-CONTENT-COPY.md` tampil dengan harga Rupiah akurat; filter kategori bekerja mulus tanpa reload; menu berstatus `habis` dari Admin otomatis ditandai tidak tersedia |
| `F-03` | Scan QR Meja & Self-Order Langsung dari Meja | P0 (Must) | Pelanggan scan QR meja (`/pesan?meja=01` .. `20`) atau pilih Bungkus, memilih menu + varian (Paha/Dada, Nasi Uduk/Putih, ukuran Usus, catatan pedas), memilih bayar **Tunai di Kasir** atau **QRIS Statis Warung** (tampil gambar QRIS warung & total Rp), lalu mengirim pesanan | URL `/pesan?meja=04` mengunci label "Meja 04" otomatis; keranjang menghitung total Rupiah akurat; checkout menyimpan order valid ke tabel `orders` Supabase, menampilkan layar status pesanan aktif, dan mengaitkan `member_id` jika pelanggan sudah login/mengisi No. HP |
| `F-04` | PWA Installable & Mobile-First Android UX | P0 (Must) | Web app dapat di-install ke layar utama Android/iOS (`manifest.ts`, ikon PWA, service worker offline-shell); tampilan HP (`390px`) super simpel dengan menu sebagai spotlight utama, **Banner Poin & Saldo yang menonjol jelas**, dan **Bottom Navigation 4 Tab** (`Menu`, `Pesanan`, `Poin & QR`, `Akun`) | Lighthouse/DevTools mendeteksi PWA manifest & service worker valid; tombol `Install App` memicu prompt install (atau panduan iOS Safari); pada lebar `390px` tidak ada horizontal overflow dan informasi saldo/aturan poin langsung terbaca jelas tanpa ikon kecil tersembunyi |
| `F-05` | Daftar & Masuk Member Super Simpel (No. HP + Nama) | P0 (Must) | Pendaftaran member ramah warga desa: cukup isi **Nomor HP** + **Nama**, tanpa email, tanpa Google login, tanpa password wajib; sesi tersimpan lama via signed HttpOnly cookie | Input `0812...` / `+62812...` dinormalisasi ke `62812...`; daftar baru langsung membuat `member_code` (`SMK-XXXX`) dan mengarahkan ke `/member`; masuk ulang dengan Nomor HP terdaftar langsung membuka kartu member tanpa error |
| `F-06` | Dashboard Kartu Member Digital, Saldo & Riwayat Poin | P0 (Must) | Menampilkan Kartu Member Digital warna arang gelap dengan QR Code pribadi siap scan, saldo poin besar, progress bar menuju hadiah terdekat, dan riwayat penambahan/penukaran poin | Layout cocok dengan `04-app-member-home.png` (dan versi ringkasnya di Android); QR Code merender payload valid `member_code`; saldo dan riwayat sinkron realtime/akurat dengan tabel `point_ledger` |
| `F-07` | Katalog Tukar Poin & Voucher Barcode/QR Konfirmasi Admin | P0 (Must) | Pelanggan melihat seluruh menu hadiah (`10–100 Poin`), status `Bisa Ditukar` / `Kurang X Poin`, lalu membuat Voucher Klaim aktif (timer 10 menit) berisi QR/Barcode + kode `MK-XXXX` untuk ditunjukkan ke Admin secara tatap muka | Layout cocok dengan `05-app-tukar-poin.png`; tombol `Tukar` nonaktif jika saldo kurang; hanya 1 voucher `pending` aktif per member pada saat bersamaan; tombol `Batalkan Klaim` membatalkan voucher tanpa memotong poin |
| `F-08` | Monitor Pesanan Masuk Realtime di HP Admin & HP Ibu (Dapur) | P0 (Must) | Pesanan dari QR meja/bungkus langsung masuk realtime ke halaman `/admin/pesanan` di HP Admin dan HP Ibu dengan **bunyi notifikasi bel/ding**, nomor meja, detail item & varian, metode bayar, dan tombol status (`Baru` → `Dimasak` → `Diantar` → `Lunas & Selesai`) | Saat order baru dibuat di perangkat pelanggan, HP Admin & HP Ibu menerima kartu pesanan dalam < 2 detik lewat Supabase Realtime disertai bunyi notifikasi (setelah interaksi awal) dan badge angka; tombol ubah status memperbarui status di layar pelanggan juga; tersedia tombol opsional kirim ringkasan via WhatsApp |
| `F-09` | Panel Kasir Admin: Scan QR Member & Tambah Poin (QRIS / Tunai) | P0 (Must) | Admin scan QR member lewat kamera HP (`html5-qrcode`) atau cari No. HP, memasukkan nominal belanja (atau 1-klik tarik dari pesanan meja yang `Lunas`), memilih `QRIS Warung (+1 Bonus)` atau `Tunai`, melihat preview poin, lalu mencatat poin atomik | Layout cocok dengan `06-app-kasir-panel.png`; perhitungan poin `floor(amount / point_unit) + qris_bonus` diverifikasi di server; transaksi mencatat entri di `point_ledger` dan menaikkan `members.points_balance` secara atomik (anti double-submit) |
| `F-10` | Panel Admin: Scan Barcode/QR & Konfirmasi Tunggal Tukar Poin | P0 (Must) | Admin scan QR/Barcode klaim dari HP pelanggan (atau ketik kode `MK-XXXX`) → melihat identitas member & menu hadiah yang diminta → klik **Valid & Potong Poin** (atau `Tolak`) sebagai otorisasi tunggal sebelum menyampaikan ke Ibu/Ayah di dapur | Scan/input kode valid menampilkan tiket klaim; klik konfirmasi memotong poin dan mengubah status klaim menjadi `completed` secara atomik via Postgres RPC; kode kadaluarsa (`>10 menit`) atau sudah terpakai ditolak dengan pesan error jelas; poin tidak pernah bisa minus |
| `F-11` | Manajemen Menu, Foto Asli, Aturan Poin & Cetak QR Meja | P1 (Should) | Admin dapat menambah/mengedit/menonaktifkan menu, mengunggah foto asli makanan & gambar QRIS statis warung ke Supabase Storage, mengubah rasio Rp/poin & katalog hadiah, serta mengunduh/mencetak kartu QR Meja (`Meja 01`–`Meja 20`) siap tempel | CRUD menu & upload gambar tersimpan ke Supabase dan langsung terlihat di katalog publik; perubahan rasio poin/hadiah langsung berlaku; halaman Cetak QR Meja menghasilkan layout rapi siap `window.print()` dengan QR unik per nomor meja |
| `F-12` | Keamanan Role Staf (Admin & Dapur), SEO Lokal & Performa | P0 (Must) | Login staf email+password via Supabase Auth (`admin` akses penuh; `dapur` akses monitor & status pesanan), RLS Postgres ketat, validasi `zod`, JSON-LD `Restaurant` untuk Luragung Kuningan, sitemap/robots, & optimasi aset | Akun `dapur` tidak bisa memotong/menambah poin atau mengubah harga; seluruh API mutasi menolak request tanpa sesi staf/member sah (`401`/`403`); metadata, OpenGraph, `robots.txt`, `sitemap.xml`, dan JSON-LD valid |

---

## 5. Daftar Tools & Persiapan Wajib Instal (Panduan Anti-Bingung AI Coding Agent)

> Rincian perintah terminal lengkap ada di `docs/05-ARCHITECTURE.md` Bagian 2. AI coding agent di Sesi 2 WAJIB memeriksa dan menginstal seluruh daftar berikut secara berurutan:

- **Runtime & Package Manager:** `Node.js >= 20.9 LTS` (disarankan v22 LTS) + `npm` (bawaan Node).
- **Framework & Styling:** `next@latest` (Next.js 16 App Router), `react@latest`, `react-dom@latest`, `typescript`, `tailwindcss@latest` (v4), `@tailwindcss/postcss`.
- **Database, Auth, Realtime & Storage:** `@supabase/supabase-js`, `@supabase/ssr`, dan `supabase` (CLI opsional untuk push migrasi SQL).
- **Validasi, Ikon & Utilitas UI:** `zod`, `lucide-react`, `clsx`, `tailwind-merge`, `sonner` (toast notifikasi bersih).
- **Fitur Barcode/QR Member, Voucher & QR Meja:** `qrcode.react` (render QR pelanggan, voucher, & cetak QR meja) + `html5-qrcode` (kamera scanner QR di HP Admin/Kasir).
- **QA Visual Otomatis (Dev Only):** `playwright` (opsional untuk screenshot cek `1440px` dan `390px`).

---

## 6. Explicit Non-Goals (Out of Scope for v1.0)

> AI coding agent DILARANG menambahkan fitur di bawah tanpa persetujuan eksplisit pemilik usaha:

- Integrasi payment gateway berbayar (Midtrans, Xendit, Tripay) dengan potongan fee transaksi — MVP v1.0 memakai **QRIS Statis Warung** + konfirmasi Admin agar biaya potongan 0%.
- Integrasi kurir delivery online (GoFood, GrabFood, ShopeeFood, Biteship/RajaOngkir) — aplikasi fokus pada makan di tempat (QR Meja) dan bungkus langsung di warung.
- Aplikasi native terpisah (React Native / Flutter / build Play Store & App Store berbayar) — kebutuhan aplikasi HP dipenuhi lewat **PWA Installable** dengan navigasi Android-friendly.
- Sistem akuntansi laba-rugi kompleks, manajemen stok bahan baku gramasi, atau penggajian karyawan.
- Login Google OAuth, verifikasi email, atau OTP SMS berbayar untuk pelanggan warung.

---

## 7. Non-Functional Requirements & Quality Bar

- **Responsiveness:** Zero horizontal overflow di Desktop (`1440px`), Tablet (`768px`), dan Android Mobile (`390px` & `360px`). Target sentuh tombol minimal `44x44px` di layar HP agar ramah jari warga desa & kasir saat sibuk.
- **Performance:** LCP `<= 2.5s` pada koneksi 4G seluler desa, CLS `<= 0.1`, gambar menu terkompresi via `next/image`.
- **Accessibility:** Kontras teks minimal WCAG AA (`>= 4.5:1`), navigasi keyboard aktif, label form jelas berbahasa Indonesia sehari-hari.
- **Browser Support:** Chrome Android (prioritas utama), Safari iOS, Chrome/Edge Desktop.
