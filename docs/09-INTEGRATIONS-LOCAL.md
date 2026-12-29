# 09 — Local Indonesia, QRIS Warung, WhatsApp & PWA Integrations: Pecel Lele Sido Mampir Mas Koko

> Modul aktif untuk alur pembayaran QRIS Statis Warung (0% biaya gateway), pemesanan meja & notifikasi HP Admin/Ibu, tautan WhatsApp & Google Maps lokal Kuningan, serta standar format Indonesia (`Rp`, `628...`, `WIB`).

---

## 1. Alur Pembayaran QRIS Statis Warung & Tunai (Zero Fee Gateway)

- **Model Terpilih:** **QRIS Statis Warung + Validasi Admin (Mas Koko)** — tanpa payment gateway pihak ketiga (Midtrans/Xendit/Tripay) agar UMKM tidak terkena potongan biaya platform tambahan.
- **Supported Payment Methods:**
  1. `qris` — **QRIS Statis Warung** *(pelanggan scan QRIS fisik di meja/kasir atau gambar QRIS yang tampil di layar `/pesan` saat memilih metode QRIS; berhak mendapat **+1 Bonus Poin** jika total belanja `>= Rp 20.000` dan toggle bonus aktif di Admin)*.
  2. `tunai` — **Bayar Tunai di Kasir** *(pelanggan pesan dari meja, makan dulu / bayar langsung di kasir, tetap mendapat poin normal Rp 5.000 = 1 Poin)*.
- **Siklus Status Pesanan & Pemberian Poin:**
  - `baru` (masuk realtime ke HP Admin & HP Ibu + bel ding) → `dimasak` (Ibu/Ayah mulai memasak) → `diantar` (pesanan diantar ke meja pelanggan) → `lunas` (Admin konfirmasi uang tunai/QRIS sudah diterima → poin otomatis dicatat ke member terkait via RPC atomik!) | `dibatalkan`.
- **Pengelolaan Gambar QRIS Warung:**
  - Pemilik dapat menaruh gambar QRIS asli di `public/images/qris-warung.png` atau mengunggahnya kapan saja lewat `/admin/menu` (tersimpan di Supabase Storage & `store_settings.qris_image_url`).
  - Jika gambar belum diunggah, UI tetap berfungsi mulus dengan menampilkan pesan jelas: *"Silakan scan QRIS Mas Koko yang terpasang di meja atau meja kasir, lalu tunjukkan bukti bayar ke kasir."*

---

## 2. Notifikasi Pesanan ke HP Admin & HP Ibu + Backup WhatsApp

- **Kanal Utama (Otomatis & Gratis — Supabase Realtime + Web Audio Bell):**
  - HP Admin (Mas Koko) dan HP Ibu sama-sama dapat membuka dan meng-install PWA ini ke layar utama HP Android mereka, lalu login di `/admin/login` (Mas Koko dengan akun role `admin`; Ibu dengan akun role `dapur`) dan membiarkan halaman `/admin/pesanan` terbuka saat jam operasional `15.30–22.00 WIB`.
  - Setiap pelanggan selesai scan QR meja dan menekan `Kirim Pesanan`, Supabase Realtime langsung mendorong data pesanan baru ke kedua HP tersebut dalam `< 2 detik` disertai bunyi bel `ding-dong` yang disintesis langsung lewat **Web Audio API** (`src/lib/sound.ts`, nol ketergantungan file MP3 eksternal).
  - Tambahkan fitur opsional **Screen Wake Lock API** (`navigator.wakeLock.request('screen')`) dengan toggle *"Cegah Layar Mati Saat Jam Buka"* di `/admin/pesanan` agar layar HP dapur Ibu tidak mudah sleep saat menerima pesanan!
- **Kanal Sekunder / CTA WhatsApp (`wa.me`):**
  - Nomor diambil dari environment variable `NEXT_PUBLIC_WARUNG_WA_NUMBER` (atau `store_settings.whatsapp_number`), dinormalisasi ketat ke format `628xxxxxxxxxx`.
  - **CTA Publik di Footer Lokasi:**
    `https://wa.me/<WA_NUMBER>?text=Halo%20Mas%20Koko%2C%20saya%20mau%20tanya%20menu%20atau%20pesan%20di%20Pecel%20Lele%20Sido%20Mampir%20Luragung.`
  - **Tombol Opsional Salin/Kirim Ringkasan Pesanan ke WA Warung:** Tersedia di layar konfirmasi pelanggan (`/pesan`) sebagai jalur cadangan jika pelanggan ingin langsung menghubungi Ibu/Admin lewat WhatsApp terkait catatan khusus atau pesanan rombongan keluarga besar.
  - **Aturan Penempatan CTA WA:** Letakkan secara rapi pada Footer Lokasi dan layar Konfirmasi Pesanan — **jangan** pakai tombol WA mengambang yang menimpa Bottom Navigation Bar Android atau tombol keranjang belanja!

---

## 3. Google Maps Lokasi Warung (Luragung, Kuningan)

- **Alamat Tampilan:** `Jl. Raya Luragung - Kuningan, Margasari, Kec. Luragung, Kabupaten Kuningan, Jawa Barat 45581`.
- **Tautan Tombol `Buka Google Maps`:**
  - Prioritaskan `NEXT_PUBLIC_WARUNG_MAPS_URL` jika pemilik sudah menaruh tautan pin Google Maps spesifik.
  - Fallback otomatis yang valid:
    `https://www.google.com/maps/search/?api=1&query=Pecel+Lele+Sido+Mampir+Mas+Koko+Jl.+Raya+Luragung+Kuningan+Margasari+45581`.

---

## 4. Standar Format Indonesia (`id-ID`)

- **Mata Uang Rupiah (`IDR`):**
  - Simpan angka bulat `INTEGER` di database (`20000`).
  - Render menggunakan helper `formatRupiah(amount)` berbasis `new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })` -> menghasilkan format rapi `Rp 20.000`.
- **Normalisasi Nomor HP Indonesia (`normalizePhoneID`):**
  - Terima input pelanggan seperti `0812-3456-7890`, `+62 812 3456 7890`, atau `6281234567890`.
  - Hapus spasi/strip/simbol, ubah awalan `0` menjadi `62`, validasi panjang `10–15` digit diawali `628`.
  - Untuk tampilan UI yang akrab di mata warga lokal, boleh tampilkan versi mudah dibaca `0812-3456-7890` sembari menyimpan bentuk kanonis `6281234567890` di database!
- **Zona Waktu & Status Buka Otomatis (`Asia/Jakarta` / WIB):**
  - Seluruh timestamp database disimpan dalam UTC; tampilkan dengan zona waktu `Asia/Jakarta` (cth: `29 Des 2026, 19.15 WIB`).
  - Helper `isWarungOpenWIB()` mengecek jam lokal WIB terhadap jam operasional `15:30` – `22:00` untuk menampilkan indikator hijau `Buka 15.30 - 22.00 WIB` atau status netral `Tutup · Buka pukul 15.30 WIB`.

---

## 5. Integrasi Eksternal & Fallback Matrix

| Service / Browser API | Direction | Auth & Failure Fallback | Env Variables |
| :--- | :--- | :--- | :--- |
| Supabase Postgres + Auth + Storage + Realtime | Outbound & Realtime WebSocket | Gunakan `NEXT_PUBLIC_SUPABASE_ANON_KEY` + RLS & server-side `SUPABASE_SERVICE_ROLE_KEY`; jika belum terkonfigurasi di local dev, katalog publik tetap render dari `src/lib/seed-data.ts` dengan banner peringatan konfigurasi di `/admin` | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| Camera API (`html5-qrcode`) | Browser Device API (HTTPS) | Jika izin kamera ditolak atau perangkat desktop tanpa webcam, otomatis arahkan ke kolom input manual Nomor HP / Kode Klaim `MK-XXXX` | *(tidak perlu env)* |
| Web Audio API + Wake Lock API | Browser Device API | Diaktifkan setelah 1 ketukan tombol `Aktifkan Suara Bel` di HP Admin/Ibu; jika browser tidak mendukung Wake Lock, tetap berjalan normal tanpa error | *(tidak perlu env)* |
| WhatsApp (`wa.me`) & Google Maps | Outbound Deep Link | Terbuka di tab baru / aplikasi native Android; fallback query alamat otomatis jika env belum diisi | `NEXT_PUBLIC_WARUNG_WA_NUMBER`, `NEXT_PUBLIC_WARUNG_MAPS_URL` |
