# 02 — Content Strategy, Subject Inventory & Copywriting: Pecel Lele Sido Mampir Mas Koko

> **Aturan Mutlak:** Seluruh judul, subjudul, harga menu, alamat, jam buka, dan slot media di UI WAJIB bersumber dari dokumen ini. Dilarang menulis teks fiktif atau mengubah harga tanpa persetujuan pemilik.

---

## 1. Subject Inventory (Fakta Otentik Usaha)

1. **Nama Usaha:** Pecel Lele Sido Mampir Mas Koko.
2. **Alamat Lengkap:** Jl. Raya Luragung - Kuningan, Margasari, Kec. Luragung, Kabupaten Kuningan, Jawa Barat 45581.
3. **Jam Operasional:** Buka setiap hari pukul **15.30 – 22.00 WIB**.
4. **Keunggulan 1 — Sambal Terasi Uleg Dadakan:** Sambal terasi selalu diuleg segar saat pesanan masuk sehingga aroma terasi dan cabainya masih hangat dan nendang.
5. **Keunggulan 2 — Lele Rasa Juara:** Ikan lele digoreng garing di luar, lembut gurih di dalam, dan tidak berbau amis.
6. **Keunggulan 3 — Nasi Uduk Ternikmat:** Nasi uduk hangat, pulen, harum rempah dan ditaburi bawang goreng — cocok disantap dengan sambal terasi dadakan.
7. **Keunggulan 4 — Tempat Luas & Cocok untuk Keluarga:** Area makan lapang dan nyaman untuk rombongan maupun makan malam bersama keluarga (bukan warung sempit).
8. **Menu Utama Sudah Lengkap:** Setiap porsi lauk utama (Pecel Lele, Pecel Ayam potong 4 Paha/Dada, Bebek Goreng) **sudah termasuk Sambal Terasi Uleg Dadakan + Lalapan segar**.
9. **Struktur Harga Jujur & Terjangkau:** Lauk saja mulai **Rp 15.000** (Lele), **Rp 18.000** (Ayam), **Rp 28.000** (Bebek); Paket lengkap + Nasi Putih/Uduk mulai **Rp 20.000**; Tahu/Tempe **Rp 1.000**; Es Teh Tawar **Rp 2.000** / Manis **Rp 4.000** / Es Jeruk **Rp 5.000**.
10. **Pemesanan Praktis Scan QR Meja:** Pelanggan tinggal duduk, scan QR di meja, pilih menu & varian, bayar tunai di kasir atau QRIS warung, lalu pesanan langsung dimasak Ibu/Ayah dan diantar ke meja.
11. **Member Poin Tanpa Ribet:** Daftar cukup isi **Nomor HP & Nama** (tanpa email/password). Belanja **Rp 5.000 = 1 Poin** (+1 Bonus Poin jika bayar QRIS min. Rp 20.000), bisa ditukar langsung secara tatap muka di warung dengan konfirmasi scan QR oleh Admin Mas Koko.

---

## 2. Voice, Tone & Anti-Cliché Copy Blacklist

- **Language:** `Bahasa Indonesia (id-ID)` yang hangat, ramah, akrab, jelas, dan mudah dipahami seluruh kalangan (termasuk orang tua & warga desa di Luragung, Kuningan).
- **Brand Voice:** Ramah ala tuan rumah kuliner keluarga yang jujur dan bangga dengan masakannya — tidak kaku, tidak sok kebarat-baratan, dan tidak norak.
- **Tone Rules:**
  - Utamakan kalimat pendek, angka Rupiah dan Poin yang tegas, serta instruksi tombol yang langsung jelas aksi dan hasilnya (misal: *"Kirim Pesanan ke Dapur"*, *"Tunjukkan ke Mas Koko"*).
  - Hindari istilah teknis asing di layar pelanggan (ganti *"Redeem Voucher"* -> *"Tukar Poin"*, *"Loyalty Tier"* -> *"Hadiah Poin"*, *"Checkout"* -> *"Kirim Pesanan"*).
- **Hard Copy Blacklist (DILARANG keras muncul di UI):**
  - Buzzword generik ("Solusi Kuliner Terdepan", "Pengalaman Kuliner Tak Terlupakan", "Revolusi Rasa", "Next-Gen Food Experience", "Seamless Ordering").
  - Angka klaim palsu ("10.000+ pelanggan puas", "Rating 5.0 bintang", "Sejak 1995") yang tidak pernah disampaikan pemilik.
  - Placeholder strings (`Lorem ipsum`, `Sample text`, `Coming soon`, `Menu deskripsi di sini`).

---

## 3. Daftar Menu & Harga Resmi (Master Seed Data)

| Kategori | Nama Menu | Varian / Catatan | Harga Resmi (IDR) | Slot Foto Lokal (`public/images/menu/`) |
| :--- | :--- | :--- | :---: | :--- |
| `paket-nasi` | **Paket Pecel Lele + Nasi** | Pilihan: Nasi Uduk / Nasi Putih *(+ Sambal & Lalapan)* | `20000` | `paket-pecel-lele.jpg` |
| `paket-nasi` | **Paket Pecel Ayam + Nasi** | Pilihan: Paha / Dada & Nasi Uduk / Nasi Putih *(+ Sambal & Lalapan)* | `23000` | `paket-pecel-ayam.jpg` |
| `paket-nasi` | **Paket Bebek Goreng + Nasi** | Pilihan: Nasi Uduk / Nasi Putih *(+ Sambal & Lalapan)* | `33000` | `paket-bebek.jpg` |
| `lauk-saja` | **Pecel Lele (Lauk Saja)** | Sudah termasuk Sambal Terasi Uleg Dadakan & Lalapan | `15000` | `lele-saja.jpg` |
| `lauk-saja` | **Pecel Ayam Potong 4 (Lauk Saja)** | Pilihan: Paha / Dada *(+ Sambal & Lalapan)* | `18000` | `ayam-saja.jpg` |
| `lauk-saja` | **Bebek Goreng (Lauk Saja)** | Sudah termasuk Sambal Terasi Uleg Dadakan & Lalapan | `28000` | `bebek-saja.jpg` |
| `tambahan` | **Tahu Goreng** | Per potong, goreng hangat | `1000` | `tahu-tempe.jpg` |
| `tambahan` | **Tempe Goreng** | Per potong, goreng hangat | `1000` | `tahu-tempe.jpg` |
| `tambahan` | **Usus Goreng** | Varian porsi: Kecil (`Rp 3.000`) / Sedang (`Rp 4.000`) / Besar (`Rp 5.000`) | `3000` *(mulai)* | `usus-goreng.jpg` |
| `tambahan` | **Ati Ampela Goreng** | Per tusuk / potong | `3000` | `ati-ampela.jpg` |
| `tambahan` | **Kepala Ayam Goreng** | Per potong | `3000` | `kepala-ayam.jpg` |
| `tambahan` | **Kepala Bebek Goreng** | Per potong | `6000` | `kepala-bebek.jpg` |
| `tambahan` | **Kol Goreng** | Goreng renyah manis *(harga default Rp 4.000, dapat diubah Admin)* | `4000` | `kol-goreng.jpg` |
| `tambahan` | **Nasi Uduk** | Harum, pulen, tabur bawang goreng | `5000` | `nasi-uduk.jpg` |
| `tambahan` | **Nasi Putih** | Nasi putih hangat | `5000` | `nasi-putih.jpg` |
| `tambahan` | **Tambah Sambal Terasi** | Sambal terasi uleg dadakan ekstra | `3000` | `sambal-terasi.jpg` |
| `tambahan` | **Tambah Sambal + Lalapan** | Sambal terasi + kemangi, timun, kol segar | `4000` | `sambal-lalapan.jpg` |
| `minuman` | **Es Teh Tawar** | Segar dingin / hangat | `2000` | `es-teh.jpg` |
| `minuman` | **Es Teh Manis** | Manis pas segar / hangat | `4000` | `es-teh.jpg` |
| `minuman` | **Es Jeruk** | Perasan jeruk segar / hangat | `5000` | `es-jeruk.jpg` |

---

## 4. Section-by-Section Argument & Ready-to-Use Copy

### Section 01: Hero (`docs/mockups/01-hero.png`)
- **Claim / Purpose:** Menunjukkan identitas kuliner hangat Mas Koko, menu andalan, dan sistem poin dalam satu pandangan pertama tanpa kartu menumpuk di foto makanan.
- **Navigation Links:** `Menu`, `Poin & Hadiah`, `Lokasi` | Actions: `Masuk Member`, `Install App`.
- **Live Status Line:** `Buka 15.30 - 22.00 WIB · Margasari, Luragung` *(atau otomatis `Tutup · Buka lagi pukul 15.30 WIB` di luar jam operasional)*.
- **Headline (H1):** `Lele Juara, Sambal Uleg Dadakan, Luas untuk Keluarga.`
- **Subheadline:** `Pecel lele, pecel ayam potong empat, bebek goreng, hingga nasi uduk hangat. Bayar QRIS atau tunai, kumpulkan poin, dan tukar langsung jadi menu gratis di kasir.`
- **Primary CTA:** `Lihat Menu & Harga` -> scroll ke `#menu` (atau langsung `/pesan` jika datang dari QR meja).
- **Secondary CTA:** `Daftar Member Poin` -> menuju `/member/masuk`.
- **Proof Strip (3 Fakta Nyata):**
  - `Mulai Rp 15.000` — `Sudah termasuk sambal & lalapan`
  - `Rp 5.000 = 1 Poin` — `Tukar tatap muka di kasir`
  - `Tempat Luas` — `Nyaman makan bareng keluarga`

### Section 02: Katalog Menu & Harga (`docs/mockups/02-menu-katalog.png`)
- **Heading (H2):** `Menu Andalan & Daftar Harga`
- **Subtitle:** `Semua menu lauk utama sudah termasuk Sambal Terasi Uleg Dadakan & Lalapan segar.`
- **Filter Tabs:** `Semua`, `Paket Nasi`, `Lauk Saja`, `Tambahan & Jeroan`, `Minuman`.
- **Banner Spotlight Poin di Mobile Android (Tampil Jelas di Atas/Bawah Header Menu HP):**
  - *Jika belum masuk member:* **"Kumpulkan Poin Setiap Makan! Rp 5.000 = 1 Poin · 60 Poin Gratis Paket Lele."** + Tombol besar `Daftar Pakai No. HP`.
  - *Jika sudah masuk member:* **"Saldo Poin Kamu: [X] Poin · [Progress menuju hadiah terdekat]"** + Tombol cepat `Tukar Poin` & `QR Saya`.
- **Bottom Add-On Strip:** `Tambahan Satuan: Tahu / Tempe Rp 1.000 · Nasi Putih / Uduk Rp 5.000 · Tambah Sambal Rp 3.000 · Sambal + Lalapan Rp 4.000`.

### Section 03: Cara Poin, Menu Hadiah & Lokasi (`docs/mockups/03-cara-poin-qris.png`)
- **Heading (H2):** `Cukup Nomor HP & Nama, Kumpulkan Poin Setiap Makan`
- **Subtitle:** `Tanpa ribet email atau password. Belanja Rp 5.000 = 1 Poin, berlaku untuk bayar QRIS maupun tunai di kasir.`
- **3 Langkah:**
  - `01` **Daftar 10 Detik:** `Masukkan Nomor HP & Nama, langsung dapat Kartu QR Member di HP.`
  - `02` **Scan di Kasir (QRIS / Tunai):** `Tunjukkan QR Member saat bayar. Dapat +1 Bonus Poin untuk pembayaran QRIS.`
  - `03` **Tukar Menu Tatap Muka:** `Pilih menu hadiah di aplikasi, lalu tunjukkan barcode/QR klaim langsung ke Mas Koko untuk dikonfirmasi.`
- **Reward Ladder Heading (H3):** `Menu yang Bisa Ditukar Poin di Kasir` | CTA: `Daftar Member Sekarang →`
- **Location & Footer Bar:**
  - Brand: `Sido Mampir — Pecel Lele Mas Koko`
  - Address: `Jl. Raya Luragung - Kuningan, Margasari, Kec. Luragung, Kab. Kuningan, Jawa Barat 45581`
  - Hours Badge: `Buka Setiap Hari 15.30 - 22.00 WIB`
  - Actions: `Chat WhatsApp` & `Buka Google Maps`

### Section 04–06: Microcopy Layar Aplikasi (Member, Self-Order & Admin)
- **Form Daftar/Masuk Member (`/member/masuk`):**
  - Judul: `Masuk atau Daftar Member Poin`
  - Subjudul: `Cukup masukkan Nomor HP dan Nama. Tanpa email, tanpa ribet password.`
  - Field 1: `Nomor HP / WhatsApp` (placeholder: `Contoh: 081234567890`)
  - Field 2: `Nama Lengkap atau Panggilan` (placeholder: `Contoh: Kang Dedi`)
  - Tombol Submit: `Buka Kartu Member Saya`
- **Layar Self-Order QR Meja (`/pesan`):**
  - Banner Meja: `Pesanan untuk Meja [Nomor]` *(atau `Pesanan Bungkus / Bawa Pulang`)*
  - Pilihan Bayar: `Bayar Tunai di Kasir` | `Bayar QRIS Warung (+1 Bonus Poin)`
  - Pesan Konfirmasi Terkirim: `Pesanan Meja [Nomor] sudah masuk ke dapur Mas Koko! Silakan duduk santai, pesanan segera dimasak dan diantar.`
- **Layar Voucher Klaim Member (`docs/mockups/05-app-tukar-poin.png`):**
  - Instruksi: `Tunjukkan barcode/QR atau sebutkan kode [MK-XXXX] langsung ke Mas Koko di kasir. Setelah dikonfirmasi, pesanan hadiah langsung dimasakkan.`
- **Pesan Validasi & Error Ramah:**
  - Nomor HP salah: `Nomor HP belum lengkap. Masukkan nomor yang diawali 08 atau 628.`
  - Poin kurang: `Poin belum cukup. Kurang [X] poin lagi untuk menukar menu ini.`
  - Voucher kadaluarsa: `Kode klaim sudah lewat batas waktu 10 menit. Silakan buat klaim baru dari halaman Tukar Poin.`

---

## 5. Real Media & Asset Inventory

| Asset Slot | Source Type | Status / Path | Implementation Rule |
| :--- | :--- | :--- | :--- |
| Brand Emblem & Wordmark | `Generated` (Custom SVG Code) | `src/components/ui/BrandLogo.tsx` + `public/icons/icon-192.png`, `icon-512.png` | Ikon cabai merah + daun kemangi minimalis (mengacu pada `01-hero.png`) + wordmark `Sido Mampir / PECEL LELE MAS KOKO`. Jernih di semua resolusi & dipakai untuk ikon PWA. |
| Hero Food Visual | `Owned` *(Owner Drop-In)* | `public/images/hero-pecel-lele.jpg` *(fallback: warm illustrated/curated food frame sampai foto asli ditaruh)* | Pemilik sudah memiliki foto makanan asli yang akan dimasukkan saat project berjalan. Implementasikan loader komponen `MenuImage` yang otomatis menampilkan foto dari `public/images/...` (atau URL Supabase Storage jika diupload dari Admin), dengan fallback rapi tanpa broken icon jika file lokal belum ditaruh. |
| Menu Photos (20 Item) | `Owned` *(Owner Drop-In / Supabase Storage)* | `public/images/menu/<slug>.jpg` atau URL `menus.image_url` dari Supabase Storage | Admin juga dapat mengunggah/mengganti foto tiap menu langsung dari HP di halaman `/admin/menu` tanpa perlu edit kode. |
| Gambar QRIS Statis Warung | `Owned` *(Owner Upload di Admin)* | `public/images/qris-warung.png` atau URL `store_settings.qris_image_url` | Ditampilkan pada layar Self-Order ketika pelanggan memilih metode bayar QRIS; jika pemilik belum mengunggah gambar QRIS, tampilkan info sopan *"Scan QRIS yang tersedia di meja/kasir Mas Koko"*. |
