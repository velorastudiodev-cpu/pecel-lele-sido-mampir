# 07 — Data Model, API Contract & Security: Pecel Lele Sido Mampir Mas Koko

> Modul aktif untuk database relasional Supabase Postgres, Realtime Orders, autentikasi ganda (Member Tanpa Ribet + Staf RBAC), dan keamanan mutasi poin atomik.

---

## 1. Database Schema & Entity Relationships

```mermaid
erDiagram
    MEMBERS ||--o{ POINT_LEDGER : records
    MEMBERS ||--o{ REDEMPTION_CLAIMS : creates
    MEMBERS ||--o{ ORDERS : places
    REWARDS ||--o{ REDEMPTION_CLAIMS : claimed_as
    ORDERS ||--|{ ORDER_ITEMS : contains
    MENUS ||--o{ ORDER_ITEMS : ordered_as
    STAFF_PROFILES ||--o{ POINT_LEDGER : verified_by
    STAFF_PROFILES ||--o{ REDEMPTION_CLAIMS : approved_by

    MEMBERS {
        uuid id PK
        text phone UK
        text full_name
        text member_code UK
        int points_balance
        timestamptz created_at
    }
    STAFF_PROFILES {
        uuid id PK
        text email UK
        text full_name
        text role
        boolean is_active
    }
    MENUS {
        uuid id PK
        text slug UK
        text name
        text category
        text description
        int price_idr
        jsonb variants_json
        text image_url
        boolean is_available
        boolean is_featured
        int sort_order
    }
    ORDERS {
        uuid id PK
        text order_code UK
        text order_type
        text table_number
        uuid member_id FK
        text customer_name
        text customer_phone
        text payment_method
        text status
        int total_idr
        boolean points_awarded
        text notes
        timestamptz created_at
    }
    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid menu_id FK
        text menu_name_snapshot
        text variant_label
        int unit_price_idr
        int qty
        int subtotal_idr
    }
    REWARDS {
        uuid id PK
        text title
        text description
        int points_cost
        int approx_value_idr
        text image_url
        boolean is_active
        int sort_order
    }
    REDEMPTION_CLAIMS {
        uuid id PK
        text claim_code UK
        uuid member_id FK
        uuid reward_id FK
        int points_cost_snapshot
        text status
        timestamptz expires_at
        uuid verified_by FK
        timestamptz verified_at
        timestamptz created_at
    }
    POINT_LEDGER {
        uuid id PK
        uuid member_id FK
        int delta_points
        text entry_type
        int purchase_amount_idr
        text payment_method
        uuid order_id FK
        uuid claim_id FK
        uuid staff_id FK
        text note
        timestamptz created_at
    }
    STORE_SETTINGS {
        int id PK
        int point_unit_idr
        boolean qris_bonus_enabled
        int qris_bonus_points
        int qris_bonus_min_idr
        text qris_image_url
        text whatsapp_number
        int total_tables
    }
```

### Aturan & Constraint Tabel (Wajib di `0001_initial_schema.sql`)
- Seluruh nominal Rupiah disimpan sebagai `INTEGER` (bukan float/numeric desimal).
- Seluruh waktu disimpan dalam `TIMESTAMPTZ` (UTC) dan diformat ke `Asia/Jakarta` (WIB) pada lapisan tampilan.
- `members.points_balance` diberi `CHECK (points_balance >= 0)` sehingga saldo poin secara matematis tidak mungkin minus.
- `members.phone` selalu dinormalisasi ke format kanonis `628...` dan bersifat `UNIQUE`.
- `staff_profiles.role` dibatasi `CHECK (role IN ('admin', 'dapur'))`.
- `orders.status` dibatasi `CHECK (status IN ('baru', 'dimasak', 'diantar', 'lunas', 'dibatalkan'))`.
- `redemption_claims.status` dibatasi `CHECK (status IN ('pending', 'completed', 'rejected', 'cancelled', 'expired'))`.
- Aktifkan Supabase Realtime: `ALTER PUBLICATION supabase_realtime ADD TABLE public.orders, public.redemption_claims;` agar HP Admin & HP Ibu menerima pesanan meja dan antrean tukar poin secara langsung (< 2 detik).

### Postgres Atomic RPC Functions (Anti Race-Condition & Anti Double-Click)
1. **`earn_member_points(p_member_id, p_amount_idr, p_payment_method, p_staff_id, p_order_id, p_note)`:**
   - Membaca `store_settings`, menghitung poin `floor(p_amount_idr / point_unit_idr)` + bonus QRIS jika memenuhi syarat, menyisipkan baris ke `point_ledger`, menaikkan `members.points_balance`, dan jika `p_order_id` diisi, mengunci `orders.points_awarded = true` (mencegah poin ganda untuk order yang sama).
2. **`approve_redemption_claim(p_claim_code, p_staff_id)`:**
   - Melakukan `SELECT ... FOR UPDATE` pada `redemption_claims` dan `members`.
   - Memverifikasi status masih `pending`, `expires_at > now()`, dan `members.points_balance >= points_cost_snapshot`.
   - Memotong `members.points_balance`, mengubah status klaim menjadi `completed` (mengisi `verified_by` & `verified_at`), dan menyisipkan baris `-points_cost_snapshot` ke `point_ledger` dalam satu transaksi atomik.

---

## 2. API & Server Route Contracts

| Endpoint | Method | Auth / Role | Request Schema (`zod`) | Success Response | Error Cases |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/api/member/auth` | `POST` | Public | `{ phone: string, fullName?: string }` | `200 { member, isNew }` + Set signed `HttpOnly` cookie `smk_member_session` | `400` (format No. HP/nama salah) |
| `/api/member/logout` | `POST` | Member Cookie | *(kosong)* | `200 { ok: true }` + Clear cookie | `200` (idempoten) |
| `/api/member/me` | `GET` | Member Cookie | *(cookie)* | `200 { member, ledger[], activeClaim }` | `401` (belum masuk member) |
| `/api/member/claims` | `POST` | Member Cookie | `{ rewardId: uuid }` | `201 { claim }` *(kode `MK-XXXX`, expires +10 menit)* | `400` (poin kurang), `401`, `409` (masih ada klaim aktif) |
| `/api/member/claims` | `DELETE` | Member Cookie | `{ claimId: uuid }` | `200 { status: 'cancelled' }` | `401`, `404` |
| `/api/orders` | `POST` | Public *(opsional Member Cookie)* | `{ orderType: 'meja'\|'bungkus', tableNumber?, customerName, customerPhone?, paymentMethod: 'qris'\|'tunai', notes?, items: [{ menuId, variantLabel?, qty }] }` | `201 { order, items }` *(harga dihitung ulang dari tabel `menus` di server!)* | `400` (keranjang kosong / menu habis), `429` (rate limit) |
| `/api/orders` | `GET` | Public (`?code=ORD-XXXX`) | Query `code` | `200 { order, items }` | `404` |
| `/api/admin/orders/[id]` | `PATCH` | Staff (`admin`, `dapur`) | `{ status: 'dimasak'\|'diantar'\|'lunas'\|'dibatalkan', awardPoints?: boolean }` | `200 { order, earnedPoints? }` *(hanya `admin` boleh menandai `lunas` + `awardPoints`)* | `401`, `403`, `404` |
| `/api/admin/points/earn` | `POST` | Staff (`admin` only) | `{ memberId: uuid, amountIdr: int >= 5000, paymentMethod: 'qris'\|'tunai', note? }` | `201 { earnedPoints, newBalance, ledgerEntry }` | `400`, `401`, `403`, `404` |
| `/api/admin/claims/verify` | `GET` | Staff (`admin` only) | Query `?code=MK-XXXX` | `200 { claim, member, reward }` | `401`, `403`, `404`, `410` (kadaluarsa) |
| `/api/admin/claims/verify` | `POST` | Staff (`admin` only) | `{ claimCode: string, decision: 'approve'\|'reject' }` | `200 { status, remainingPoints }` | `400` (poin kurang / sudah dipakai), `401`, `403`, `410` |
| `/api/admin/menus` | `POST`/`PATCH`/`DELETE` | Staff (`admin` only) | Schema menu `zod` | `200`/`201 { menu }` | `400`, `401`, `403` |
| `/api/admin/settings` | `PATCH` | Staff (`admin` only) | Schema aturan poin & hadiah `zod` | `200 { settings }` | `400`, `401`, `403` |

---

## 3. Authentication, Authorization (RBAC) & Security Controls

- **Dual-Track Auth Sesuai Realita Lapangan:**
  1. **Pelanggan / Member (Zero Friction untuk Desa):** Login hanya menggunakan **Nomor HP + Nama** melalui `/api/member/auth`. Server membuat token bertanda tangan **HMAC-SHA256** (`MEMBER_SESSION_SECRET`) berisi `memberId` + expiry 90 hari, disimpan di cookie `HttpOnly; SameSite=Lax; Secure` (saat produksi).
     - *Kenapa tetap aman tanpa password?* Karena pelanggan **tidak pernah bisa menambah atau memotong poin sendiri**. Barcode/QR klaim hadiah **hanya berfungsi sebagai tiket konfirmasi tatap muka di depan Admin Mas Koko**, sehingga orang lain yang iseng mengetik nomor HP tetap tidak bisa mencuri menu gratis dari jarak jauh!
  2. **Staf Warung (`admin` = Mas Koko; `dapur` = HP Ibu/Ayah):** Menggunakan **Supabase Auth (Email + Password)** dengan verifikasi baris pada tabel `staff_profiles` (`is_active = true`).
- **Role-Based Access Control (RBAC):**
  - `dapur` (HP Ibu): Hanya dapat melihat `/admin/pesanan` (Realtime) dan mengubah status pesanan `baru` → `dimasak` → `diantar`. Tidak bisa melihat/memodifikasi poin member, konfirmasi tukar hadiah, harga menu, atau pengaturan.
  - `admin` (HP Mas Koko): Akses penuh ke seluruh fitur Kasir, Validasi Tukar Poin, Pesanan & Lunas, CRUD Menu & Foto, Aturan Poin, serta Cetak QR Meja.
- **Postgres Row Level Security (RLS):**
  - Aktifkan RLS di semua tabel.
  - `menus`, `rewards`, `store_settings`: `SELECT` publik untuk item aktif; `INSERT/UPDATE/DELETE` hanya staf `admin`.
  - `orders`, `order_items`, `members`, `point_ledger`, `redemption_claims`: Tidak ada akses `SELECT *` terbuka untuk anon! Mutasi pelanggan dan member melewati API Route Server Next.js dengan validasi `zod` ketat, sementara Staf terautentikasi membaca `orders` dan `redemption_claims` melalui policy RLS berdasarkan `staff_profiles`.
- **Anti-Tampering Harga Order:** Saat pelanggan mengirim keranjang di `POST /api/orders`, server **selalu mengambil harga resmi dari tabel `menus`** — tidak pernah mempercayai subtotal harga yang dikirim dari browser.
- **Rate Limiting Ringan:** Batasi `POST /api/orders` dan `POST /api/member/auth` (misal maks. 15 permintaan/menit per IP) agar formulir publik aman dari spam.
