# 08 — SEO, Structured Data & Performance Budget: Pecel Lele Sido Mampir Mas Koko

> Modul aktif untuk halaman publik `/` dan `/pesan` guna menangkap pencarian kuliner lokal di Luragung dan Kabupaten Kuningan, Jawa Barat.

---

## 1. Search Intent & Keyword Map

- **Target Region & Language:** `id-ID` (Fokus lokal: Margasari, Kecamatan Luragung, Kabupaten Kuningan, Jawa Barat).
- **Primary Keywords:** `pecel lele luragung`, `pecel lele sido mampir mas koko`, `pecel ayam kuningan`, `bebek goreng luragung`.
- **Secondary / Long-Tail Keywords:** `tempat makan keluarga luragung kuningan`, `nasi uduk enak luragung`, `pecel lele sambal terasi dadakan kuningan`, `menu pecel lele mas koko margasari`.

---

## 2. Per-Page Metadata & Heading Architecture

| Route | Title Tag (<= 60 chars) | Meta Description (140–160 chars) | Single `<h1>` Target | Canonical & Index |
| :--- | :--- | :--- | :--- | :--- |
| `/` | `Pecel Lele Sido Mampir Mas Koko — Luragung, Kuningan` | `Pecel lele juara, ayam potong empat, bebek goreng, nasi uduk, & sambal terasi uleg dadakan di Margasari, Luragung. Tempat luas untuk keluarga & dapat poin!` | `Lele Juara, Sambal Uleg Dadakan, Luas untuk Keluarga.` | `index, follow` |
| `/pesan` | `Pesan Menu Meja — Pecel Lele Sido Mampir Mas Koko` | `Pilih menu Pecel Lele, Pecel Ayam, Bebek, dan minuman langsung dari meja Anda di Warung Sido Mampir Mas Koko Luragung. Bayar tunai atau QRIS.` | `Pesan Menu Sido Mampir` | `index, follow` *(canonical `/pesan` tanpa query `?meja=`)* |
| `/member/*` | `Kartu Member Poin — Sido Mampir Mas Koko` | `Cek saldo poin, QR member, dan tukar menu gratis tatap muka di Pecel Lele Sido Mampir Mas Koko.` | `Kartu Member Digital` | `noindex, nofollow` |
| `/admin/*` | `Panel Operasional — Sido Mampir Mas Koko` | `Panel operasional kasir dan dapur internal Pecel Lele Sido Mampir Mas Koko.` | `Kasir Poin & Penukaran Tatap Muka` | `noindex, nofollow` |

- **Strict Heading Hierarchy:** Tepat satu `<h1>` per halaman; gunakan `<h2>` untuk tiap bagian utama (`Menu Andalan & Daftar Harga`, `Cukup Nomor HP & Nama...`) dan `<h3>` untuk nama menu/sub-bagian.
- **OpenGraph & WhatsApp Link Preview:** Siapkan `og:title`, `og:description`, `og:image` (`1200x630`, idealnya menampilkan foto pecel lele hangat + nama warung), `og:locale: id_ID`, dan `twitter:card: summary_large_image` agar tautan warung terlihat menggugah selera saat dibagikan di grup WhatsApp warga Luragung.

---

## 3. Technical SEO & Structured Data (JSON-LD)

Sisipkan skrip `<script type="application/ld+json">` pada halaman `/` menggunakan tipe **`Restaurant`** (`schema.org`):
- `name`: `"Pecel Lele Sido Mampir Mas Koko"`
- `servesCuisine`: `["Indonesian", "Pecel Lele", "Pecel Ayam", "Bebek Goreng", "Nasi Uduk"]`
- `priceRange`: `"Rp 15.000 - Rp 33.000"`
- `address`: `PostalAddress` (`streetAddress: "Jl. Raya Luragung - Kuningan, Margasari"`, `addressLocality: "Kec. Luragung, Kabupaten Kuningan"`, `addressRegion: "Jawa Barat"`, `postalCode: "45581"`, `addressCountry: "ID"`)
- `openingHoursSpecification`: Setiap hari `15:30` – `22:00` (`Monday` sampai `Sunday`).
- `hasMenu`: Ringkasan item menu unggulan & harga resmi (`Offer` dalam `IDR`).
- **Crawl Infrastructure:**
  - `src/app/sitemap.ts` memuat `/` dan `/pesan`.
  - `src/app/robots.ts` mengizinkan `/` dan `/pesan`, serta memblokir `/admin`, `/member`, dan `/api`.

---

## 4. Core Web Vitals & PWA Mobile Performance Budget

Karena mayoritas pelanggan mengakses lewat jaringan 4G seluler Android di area Luragung:
- **LCP (`<= 2.5s`):** Prioritaskan gambar Hero (`priority` pada `next/image`), gunakan format modern `webp`/`avif`, dan tentukan rasio/dimensi gambar (`aspect-[16/10]`) agar CLS `<= 0.1`.
- **Fonts:** Muat `Bricolage Grotesque`, `Plus Jakarta Sans`, dan `JetBrains Mono` lewat `next/font/google` (`display: 'swap'`) dengan subset `latin` saja — nol external blocking stylesheet.
- **JavaScript Discipline:** Halaman `/` menggunakan React Server Components untuk konten statis & katalog awal; library kamera `html5-qrcode` **wajib di-dynamic import (`next/dynamic`, `ssr: false`)** hanya di `/admin` agar tidak pernah menambah beban bundle pelanggan di `/` maupun `/pesan`!
- **PWA Offline Shell (`public/sw.js`):** Cache manifest, ikon, dan shell dasar agar saat pelanggan membuka aplikasi dari Homescreen Android terasa cepat layaknya aplikasi native (data saldo/pesanan tetap `network-first` agar angka poin selalu akurat).
