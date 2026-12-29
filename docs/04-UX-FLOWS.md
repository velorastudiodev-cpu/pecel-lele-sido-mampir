# 04 — Sitemap, UX Flows & State Matrix: Pecel Lele Sido Mampir Mas Koko

---

## 1. Sitemap & Route Structure

| Route | Access Level | Primary Purpose | Linked Feature IDs |
| :--- | :--- | :--- | :--- |
| `/` | Public | Beranda warung: Hero bersih, Katalog Menu & Harga, Alur Poin Simpel, Daftar Hadiah, Lokasi Margasari Luragung & CTA WhatsApp/Maps | `F-01`, `F-02`, `F-04`, `F-12` |
| `/pesan` | Public *(+ query `?meja=01`)* | Halaman Self-Order QR Meja (atau Bungkus): pilih menu + varian, keranjang, isi/deteksi member No. HP, pilih bayar Tunai/QRIS Warung, pantau status pesanan aktif | `F-02`, `F-03`, `F-04` |
| `/member/masuk` | Public | Daftar & Masuk Member 10 detik: cukup ketik **Nomor HP + Nama** (tanpa email/password/Google) | `F-04`, `F-05` |
| `/member` | Member Cookie Session | Dashboard Member PWA: Saldo & Progres Poin menonjol (Android-first), Kartu Member Digital + QR Code pribadi, Riwayat Poin lengkap | `F-04`, `F-06` |
| `/member/tukar` | Member Cookie Session | Katalog Menu Hadiah Poin + penerbitan Voucher Barcode/QR & kode `MK-XXXX` (10 menit) untuk ditunjukkan & dikonfirmasi Admin | `F-04`, `F-07` |
| `/admin/login` | Public | Login khusus staf (`Admin / Mas Koko` & `Dapur / HP Ibu`) memakai Email + Password Supabase Auth | `F-12` |
| `/admin` | Staff (`admin`) | Panel Kasir Utama: Scan QR Member, catat belanja QRIS/Tunai (+Poin), dan Scan Barcode/QR konfirmasi tunggal Tukar Poin tatap muka | `F-09`, `F-10` |
| `/admin/pesanan` | Staff (`admin`, `dapur`) | Monitor Pesanan Masuk Realtime di HP Admin & HP Ibu: notifikasi suara ding, detail meja/bungkus & varian, tombol `Masak` → `Antar` → `Lunas (+Poin)` | `F-08`, `F-09` |
| `/admin/menu` | Staff (`admin`) | Kelola Menu, Harga, Stok (`Tersedia`/`Habis`), upload foto makanan asli & gambar QRIS warung | `F-11` |
| `/admin/aturan-poin` | Staff (`admin`) | Atur rasio `Rp per 1 Poin`, toggle & nominal Bonus QRIS, serta kelola daftar Menu Hadiah Poin | `F-11` |
| `/admin/qr-meja` | Staff (`admin`) | Generator & tampilan siap cetak (Print/PDF) kartu QR Code untuk `Meja 01` hingga `Meja 20` | `F-11` |

---

## 2. Core User Journeys (Mermaid Diagrams)

### Flow 1: Pelanggan Scan QR Meja → Pesan → Masuk Realtime ke HP Admin & HP Ibu (`F-03`, `F-08`)
```mermaid
flowchart LR
    A["Pelanggan duduk & scan QR Meja (cth: /pesan?meja=04)"] --> B["Pilih Menu + Varian (Paha/Dada, Nasi Uduk/Putih)"]
    B --> C["Isi / Deteksi Member (No. HP + Nama, opsional)"]
    C --> D{"Pilih Metode Bayar"}
    D -->|QRIS Warung| E["Tampil QRIS Statis Warung + Total Rp -> Klik Kirim Pesanan"]
    D -->|Tunai di Kasir| F["Klik Kirim Pesanan (Bayar di Kasir)"]
    E --> G["Order masuk Realtime + Bunyi Ding di HP Admin & HP Ibu"]
    F --> G
    G --> H["Dapur (Ibu/Ayah) klik Dimasak -> Siap Antar ke Meja 04"]
    H --> I["Admin klik Lunas -> Poin Member otomatis tercatat"]
```

### Flow 2: Daftar Member 10 Detik (Desa-Friendly) & Kumpul Poin (`F-05`, `F-06`, `F-09`)
```mermaid
flowchart LR
    A["Pelanggan buka /member/masuk"] --> B["Isi Nomor HP + Nama (tanpa email/password)"]
    B --> C{"Nomor HP sudah terdaftar?"}
    C -->|Belum| D["Buat Member Baru + Generate ID SMK-XXXX & QR"]
    C -->|Sudah| E["Buka Akun Member Eksisting + Set Sesi Cookie Panjang"]
    D --> F["Tampil Kartu QR Member & Saldo Poin Besar di HP"]
    E --> F
    F --> G["Tunjukkan QR saat bayar QRIS/Tunai di Kasir"]
    G --> H["Admin scan QR -> Input Nominal & Metode -> Poin Bertambah"]
```

### Flow 3: Tukar Poin Tatap Muka dengan Konfirmasi Tunggal Admin (`F-07`, `F-10`)
```mermaid
flowchart LR
    A["Member buka /member/tukar"] --> B{"Saldo Poin >= Harga Poin Hadiah?"}
    B -->|Tidak| C["Tombol nonaktif: tampil Kurang X Poin"]
    B -->|Ya| D["Klik Tukar -> Muncul Barcode/QR & Kode MK-XXXX (10 menit)"]
    D --> E["Member tunjukkan Barcode/QR langsung ke Admin Mas Koko"]
    E --> F["Admin scan Barcode/QR di /admin"]
    F --> G{"Admin cek validitas & klik Konfirmasi?"}
    G -->|Ya Valid| H["Server potong poin atomik & status Completed"]
    H --> I["Admin langsung info ke Ibu/Ayah di dapur untuk memasak menu hadiah"]
    G -->|Tolak / Kadaluarsa| J["Voucher dibatalkan, poin member tetap utuh"]
```

---

## 3. Complete UI State Matrix (Zero Skipped States)

> Coding agent WAJIB mengimplementasikan seluruh state di tabel ini — dilarang hanya membuat kondisi normal ("happy path").

| Screen / Component | Loading State | Empty State | Error State | Success / Feedback State |
| :--- | :--- | :--- | :--- | :--- |
| Katalog Menu (`/` & `/pesan`) | Skeleton 6 kartu menu proporsi `16:10` warna `#F2E9DB` | *"Belum ada menu pada kategori ini. Pilih tab Semua untuk melihat menu tersedia."* | Banner ramah + tombol `Coba Muat Ulang` tanpa crash halaman | Transisi filter instan; toast halus saat item masuk keranjang di `/pesan` |
| Keranjang & Kirim Pesanan (`/pesan`) | Tombol `Mengirim Pesanan...` (disabled, cegah double-order) | *"Keranjang masih kosong. Pilih Pecel Lele, Ayam, atau minuman dulu ya."* | Pesan merah rapi di atas tombol; isi keranjang & nomor meja tetap utuh | Layar status pesanan aktif (`Menunggu Konfirmasi` → `Sedang Dimasak` → `Siap Diantar`) + kode pesanan |
| Daftar/Masuk Member (`/member/masuk`) | Spinner pada tombol `Membuka Kartu...` | Form bersih fokus hanya 2 input (`Nomor HP` & `Nama`) | Validasi inline per kolom (format No. HP salah / nama < 2 huruf) | Redirect langsung ke `/member` + toast *"Selamat datang, [Nama]!"* |
| Dashboard Member & Riwayat (`/member`) | Skeleton kartu QR + 3 baris riwayat | *"Belum ada riwayat poin. Tunjukkan QR Member ini ke kasir saat belanja pertama kali!"* | Pesan gagal memuat saldo + tombol `Muat Ulang` | Kartu QR tajam kontras tinggi + saldo poin & progress bar langsung terbarui |
| Katalog Tukar & Voucher (`/member/tukar`) | Skeleton daftar hadiah / tombol `Membuat Kode...` | *"Belum ada menu hadiah aktif saat ini."* | Alert jelas jika saldo berubah/kurang atau jaringan terputus | Tiket Barcode/QR tampil mencolok dengan countdown detik berjalan & tombol `Batalkan Klaim` |
| Monitor Pesanan Realtime (`/admin/pesanan`) | Indikator `Menghubungkan ke Dapur Realtime...` | *"Belum ada pesanan masuk hari ini. Pesanan dari scan QR meja akan langsung muncul di sini."* | Banner kuning `Koneksi terputus — mencoba menyambung ulang...` + tombol `Refresh Manual` | Kartu pesanan baru muncul otomatis + bunyi ding + tombol status 1 ketuk berhasil memperbarui state |
| Scanner QR Kamera (`/admin`) | Status `Menyalakan kamera...` | Pilihan fallback langsung: input cari Nomor HP atau ketik kode `MK-XXXX` | Jika izin kamera ditolak browser: pesan panduan ramah + otomatis fokus ke kotak pencarian manual (tidak buntu!) | Beep singkat + getar ringan (`navigator.vibrate`) + data member/tiket langsung terbuka |

---

## 4. Navigation, Responsive & Edge-Case Rules

- **Header Desktop vs Bottom Nav Android (`< 768px`):**
  - Desktop (`>= 768px`): Top header 1 baris bersih (`Sido Mampir` | `Menu`, `Poin & Hadiah`, `Lokasi` | `Masuk Member`, `Install App`).
  - Android/Mobile (`< 768px`): Top header super ringkas (Logo + tombol `Install App` / pill saldo poin), ditambah **Fixed Bottom Bar 4 Tab** (`Menu`, `Pesan`, `Poin & QR`, `Akun`) dengan padding bawah aman (`pb-20` pada konten utama) agar tidak pernah menutupi tombol checkout atau footer.
- **Audio Permission di HP Admin & HP Ibu:** Browser mobile memblokir autoplay audio sebelum ada sentuhan pertama. Sediakan tombol/banner 1x sentuh **`Aktifkan Suara Bel Pesanan`** di bagian atas `/admin/pesanan` (simpan preferensi di `localStorage`) agar bunyi ding pesanan baru selalu berbunyi lantang di HP Admin & HP Ibu.
- **Single Active Claim Guard:** Jika member menutup browser saat voucher klaim masih aktif (belum lewat 10 menit), membuka `/member/tukar` kembali akan otomatis memulihkan voucher aktif tersebut dari server tanpa membuat duplikat.
- **404 & Error Boundary:** Sediakan `src/app/not-found.tsx` dan `src/app/error.tsx` berbahasa Indonesia dengan palet `#FAF6EF` dan tombol kembali ke Beranda / Menu.
