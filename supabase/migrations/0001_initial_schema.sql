-- Pecel Lele Sido Mampir Mas Koko: Initial Schema, RLS, Realtime, Atomic RPCs & Seed Data
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Core tables
CREATE TABLE IF NOT EXISTS public.members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL UNIQUE CHECK (phone ~ '^628[0-9]{7,13}$'),
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  member_code text NOT NULL UNIQUE,
  points_balance integer NOT NULL DEFAULT 0 CHECK (points_balance >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'dapur')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.menus (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL CHECK (category IN ('paket-nasi', 'lauk-saja', 'tambahan', 'minuman')),
  description text NOT NULL DEFAULT '',
  price_idr integer NOT NULL CHECK (price_idr >= 0),
  variants_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  image_url text,
  badge text,
  is_available boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code text NOT NULL UNIQUE,
  order_type text NOT NULL CHECK (order_type IN ('meja', 'bungkus')),
  table_number text,
  member_id uuid REFERENCES public.members(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_phone text,
  payment_method text NOT NULL CHECK (payment_method IN ('qris', 'tunai')),
  status text NOT NULL DEFAULT 'baru' CHECK (status IN ('baru', 'dimasak', 'diantar', 'lunas', 'dibatalkan')),
  total_idr integer NOT NULL CHECK (total_idr >= 0),
  points_awarded boolean NOT NULL DEFAULT false,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  menu_id uuid REFERENCES public.menus(id) ON DELETE SET NULL,
  menu_name_snapshot text NOT NULL,
  variant_label text NOT NULL DEFAULT '',
  unit_price_idr integer NOT NULL CHECK (unit_price_idr >= 0),
  qty integer NOT NULL CHECK (qty > 0),
  subtotal_idr integer NOT NULL CHECK (subtotal_idr >= 0)
);

CREATE TABLE IF NOT EXISTS public.rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  points_cost integer NOT NULL CHECK (points_cost > 0),
  approx_value_idr integer NOT NULL CHECK (approx_value_idr >= 0),
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.redemption_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_code text NOT NULL UNIQUE,
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  reward_id uuid NOT NULL REFERENCES public.rewards(id) ON DELETE RESTRICT,
  points_cost_snapshot integer NOT NULL CHECK (points_cost_snapshot > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'rejected', 'cancelled', 'expired')),
  expires_at timestamptz NOT NULL,
  verified_by uuid REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.point_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  delta_points integer NOT NULL CHECK (delta_points <> 0),
  entry_type text NOT NULL CHECK (entry_type IN ('earn_qris', 'earn_tunai', 'redeem', 'adjustment')),
  purchase_amount_idr integer NOT NULL DEFAULT 0 CHECK (purchase_amount_idr >= 0),
  payment_method text CHECK (payment_method IN ('qris', 'tunai')),
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  claim_id uuid REFERENCES public.redemption_claims(id) ON DELETE SET NULL,
  staff_id uuid REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.store_settings (
  id integer PRIMARY KEY CHECK (id = 1),
  point_unit_idr integer NOT NULL DEFAULT 5000 CHECK (point_unit_idr >= 1000),
  qris_bonus_enabled boolean NOT NULL DEFAULT true,
  qris_bonus_points integer NOT NULL DEFAULT 1 CHECK (qris_bonus_points >= 0),
  qris_bonus_min_idr integer NOT NULL DEFAULT 20000 CHECK (qris_bonus_min_idr >= 0),
  qris_image_url text,
  whatsapp_number text,
  total_tables integer NOT NULL DEFAULT 20 CHECK (total_tables BETWEEN 1 AND 100),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Indexes
CREATE INDEX IF NOT EXISTS idx_menus_category_sort ON public.menus (category, sort_order);
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON public.orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_member ON public.orders (member_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_rewards_active_sort ON public.rewards (is_active, sort_order);
CREATE INDEX IF NOT EXISTS idx_claims_member_status ON public.redemption_claims (member_id, status);
CREATE INDEX IF NOT EXISTS idx_claims_status_expires ON public.redemption_claims (status, expires_at);
CREATE INDEX IF NOT EXISTS idx_ledger_member_created ON public.point_ledger (member_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ledger_unique_order ON public.point_ledger (order_id) WHERE order_id IS NOT NULL;

-- 3. Updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_members_updated_at ON public.members;
CREATE TRIGGER trg_members_updated_at BEFORE UPDATE ON public.members FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_menus_updated_at ON public.menus;
CREATE TRIGGER trg_menus_updated_at BEFORE UPDATE ON public.menus FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_settings_updated_at ON public.store_settings;
CREATE TRIGGER trg_settings_updated_at BEFORE UPDATE ON public.store_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Staff role helper functions for RLS
CREATE OR REPLACE FUNCTION public.is_active_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.staff_profiles
    WHERE id = auth.uid() AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.staff_profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_active = true
  );
$$;

-- 5. Enable Row Level Security on every table
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.redemption_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.point_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- Public read policies (catalog & rules only)
DROP POLICY IF EXISTS "menus_public_read" ON public.menus;
CREATE POLICY "menus_public_read" ON public.menus FOR SELECT USING (true);

DROP POLICY IF EXISTS "menus_admin_write" ON public.menus;
CREATE POLICY "menus_admin_write" ON public.menus FOR ALL USING (public.is_admin_staff()) WITH CHECK (public.is_admin_staff());

DROP POLICY IF EXISTS "rewards_public_read" ON public.rewards;
CREATE POLICY "rewards_public_read" ON public.rewards FOR SELECT USING (is_active = true OR public.is_admin_staff());

DROP POLICY IF EXISTS "rewards_admin_write" ON public.rewards;
CREATE POLICY "rewards_admin_write" ON public.rewards FOR ALL USING (public.is_admin_staff()) WITH CHECK (public.is_admin_staff());

DROP POLICY IF EXISTS "settings_public_read" ON public.store_settings;
CREATE POLICY "settings_public_read" ON public.store_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "settings_admin_write" ON public.store_settings;
CREATE POLICY "settings_admin_write" ON public.store_settings FOR UPDATE USING (public.is_admin_staff()) WITH CHECK (public.is_admin_staff());

-- Staff profiles: self read or admin read
DROP POLICY IF EXISTS "staff_self_read" ON public.staff_profiles;
CREATE POLICY "staff_self_read" ON public.staff_profiles FOR SELECT USING (id = auth.uid() OR public.is_admin_staff());

-- Orders & order_items: staff (admin & dapur) read; mutations go through server API / RPC
DROP POLICY IF EXISTS "orders_staff_read" ON public.orders;
CREATE POLICY "orders_staff_read" ON public.orders FOR SELECT USING (public.is_active_staff());

DROP POLICY IF EXISTS "order_items_staff_read" ON public.order_items;
CREATE POLICY "order_items_staff_read" ON public.order_items FOR SELECT USING (public.is_active_staff());

-- Members, point_ledger, redemption_claims: admin read only (member endpoints use signed cookie + service role)
DROP POLICY IF EXISTS "members_admin_read" ON public.members;
CREATE POLICY "members_admin_read" ON public.members FOR SELECT USING (public.is_admin_staff());

DROP POLICY IF EXISTS "ledger_admin_read" ON public.point_ledger;
CREATE POLICY "ledger_admin_read" ON public.point_ledger FOR SELECT USING (public.is_admin_staff());

DROP POLICY IF EXISTS "claims_admin_read" ON public.redemption_claims;
CREATE POLICY "claims_admin_read" ON public.redemption_claims FOR SELECT USING (public.is_admin_staff());

-- 6. Atomic Postgres RPCs for points & face-to-face redemption
CREATE OR REPLACE FUNCTION public.earn_member_points(
  p_member_id uuid,
  p_amount_idr integer,
  p_payment_method text,
  p_staff_id uuid,
  p_order_id uuid DEFAULT NULL,
  p_note text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings public.store_settings%ROWTYPE;
  v_member public.members%ROWTYPE;
  v_order public.orders%ROWTYPE;
  v_base_points integer;
  v_bonus_points integer := 0;
  v_total_points integer;
  v_new_balance integer;
  v_entry_type text;
  v_ledger_id uuid;
BEGIN
  IF p_payment_method NOT IN ('qris', 'tunai') THEN
    RAISE EXCEPTION 'INVALID_PAYMENT: Metode bayar harus qris atau tunai.';
  END IF;

  IF p_amount_idr IS NULL OR p_amount_idr < 0 THEN
    RAISE EXCEPTION 'INVALID_AMOUNT: Nominal transaksi tidak valid.';
  END IF;

  SELECT * INTO v_settings FROM public.store_settings WHERE id = 1;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'SETTINGS_MISSING: Pengaturan poin warung belum tersedia.';
  END IF;

  SELECT * INTO v_member FROM public.members WHERE id = p_member_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MEMBER_NOT_FOUND: Data member tidak ditemukan.';
  END IF;

  IF p_order_id IS NOT NULL THEN
    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'ORDER_NOT_FOUND: Pesanan tidak ditemukan.';
    END IF;
    IF v_order.points_awarded THEN
      RAISE EXCEPTION 'ALREADY_AWARDED: Poin untuk pesanan ini sudah dicatat.';
    END IF;
    UPDATE public.orders SET points_awarded = true WHERE id = p_order_id;
  END IF;

  v_base_points := floor(p_amount_idr::numeric / v_settings.point_unit_idr::numeric)::integer;
  IF p_payment_method = 'qris'
     AND v_settings.qris_bonus_enabled
     AND p_amount_idr >= v_settings.qris_bonus_min_idr THEN
    v_bonus_points := v_settings.qris_bonus_points;
  END IF;

  v_total_points := v_base_points + v_bonus_points;
  IF v_total_points <= 0 THEN
    RAISE EXCEPTION 'MIN_AMOUNT: Minimal belanja Rp % untuk mendapat 1 poin.', v_settings.point_unit_idr;
  END IF;

  v_entry_type := CASE WHEN p_payment_method = 'qris' THEN 'earn_qris' ELSE 'earn_tunai' END;

  UPDATE public.members
  SET points_balance = points_balance + v_total_points
  WHERE id = p_member_id
  RETURNING points_balance INTO v_new_balance;

  INSERT INTO public.point_ledger (
    member_id, delta_points, entry_type, purchase_amount_idr,
    payment_method, order_id, staff_id, note
  )
  VALUES (
    p_member_id, v_total_points, v_entry_type, p_amount_idr,
    p_payment_method, p_order_id, p_staff_id,
    COALESCE(NULLIF(trim(p_note), ''), CASE WHEN p_payment_method = 'qris' THEN 'Belanja via QRIS Warung' ELSE 'Belanja Tunai di Kasir' END)
  )
  RETURNING id INTO v_ledger_id;

  RETURN jsonb_build_object(
    'earned_points', v_total_points,
    'base_points', v_base_points,
    'bonus_points', v_bonus_points,
    'new_balance', v_new_balance,
    'ledger_id', v_ledger_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.approve_redemption_claim(
  p_claim_code text,
  p_staff_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_claim public.redemption_claims%ROWTYPE;
  v_member public.members%ROWTYPE;
  v_reward public.rewards%ROWTYPE;
  v_remaining integer;
BEGIN
  SELECT * INTO v_claim
  FROM public.redemption_claims
  WHERE upper(claim_code) = upper(trim(p_claim_code))
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'CLAIM_NOT_FOUND: Kode klaim tidak ditemukan.';
  END IF;

  IF v_claim.status <> 'pending' THEN
    RAISE EXCEPTION 'CLAIM_NOT_PENDING: Kode klaim sudah diproses (%).', v_claim.status;
  END IF;

  IF v_claim.expires_at <= now() THEN
    UPDATE public.redemption_claims SET status = 'expired' WHERE id = v_claim.id;
    RAISE EXCEPTION 'CLAIM_EXPIRED: Kode klaim sudah lewat batas waktu 10 menit.';
  END IF;

  SELECT * INTO v_member FROM public.members WHERE id = v_claim.member_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MEMBER_NOT_FOUND: Data member tidak ditemukan.';
  END IF;

  IF v_member.points_balance < v_claim.points_cost_snapshot THEN
    RAISE EXCEPTION 'INSUFFICIENT_POINTS: Saldo poin member tidak mencukupi.';
  END IF;

  SELECT * INTO v_reward FROM public.rewards WHERE id = v_claim.reward_id;

  UPDATE public.members
  SET points_balance = points_balance - v_claim.points_cost_snapshot
  WHERE id = v_claim.member_id
  RETURNING points_balance INTO v_remaining;

  UPDATE public.redemption_claims
  SET status = 'completed', verified_by = p_staff_id, verified_at = now()
  WHERE id = v_claim.id;

  INSERT INTO public.point_ledger (
    member_id, delta_points, entry_type, claim_id, staff_id, note
  )
  VALUES (
    v_claim.member_id,
    -v_claim.points_cost_snapshot,
    'redeem',
    v_claim.id,
    p_staff_id,
    'Tukar poin: ' || COALESCE(v_reward.title, 'Menu Hadiah')
  );

  RETURN jsonb_build_object(
    'claim_id', v_claim.id,
    'claim_code', v_claim.claim_code,
    'status', 'completed',
    'deducted_points', v_claim.points_cost_snapshot,
    'remaining_points', v_remaining
  );
END;
$$;

-- Restrict direct browser execution of atomic RPCs (called via verified server API)
REVOKE ALL ON FUNCTION public.earn_member_points(uuid, integer, text, uuid, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.approve_redemption_claim(text, uuid) FROM PUBLIC, anon, authenticated;

-- 7. Realtime publication for HP Admin & HP Dapur (Ibu)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'orders'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'redemption_claims'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.redemption_claims;
  END IF;
END $$;

-- 8. Storage bucket for owner food photos & static QRIS image
INSERT INTO storage.buckets (id, name, public)
VALUES ('warung-media', 'warung-media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "warung_media_public_read" ON storage.objects;
CREATE POLICY "warung_media_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'warung-media');

DROP POLICY IF EXISTS "warung_media_admin_write" ON storage.objects;
CREATE POLICY "warung_media_admin_write"
  ON storage.objects FOR ALL
  USING (bucket_id = 'warung-media' AND public.is_admin_staff())
  WITH CHECK (bucket_id = 'warung-media' AND public.is_admin_staff());

-- 9. Seed store_settings, 20 authentic menus, and 10 rewards
INSERT INTO public.store_settings (
  id, point_unit_idr, qris_bonus_enabled, qris_bonus_points, qris_bonus_min_idr, total_tables
)
VALUES (1, 5000, true, 1, 20000, 20)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.menus (slug, name, category, description, price_idr, variants_json, badge, is_featured, sort_order)
VALUES
  (
    'paket-pecel-lele',
    'Paket Pecel Lele + Nasi',
    'paket-nasi',
    'Lele goreng garing gurih + Nasi Uduk atau Nasi Putih + Sambal Terasi Uleg Dadakan + Lalapan segar.',
    20000,
    '[{"group":"Pilihan Nasi","required":true,"options":[{"label":"Nasi Uduk","priceDelta":0},{"label":"Nasi Putih","priceDelta":0}]}]'::jsonb,
    'Favorit',
    true,
    10
  ),
  (
    'paket-pecel-ayam',
    'Paket Pecel Ayam + Nasi',
    'paket-nasi',
    'Ayam goreng potong 4 gurih + Nasi Uduk atau Nasi Putih + Sambal Terasi Uleg Dadakan + Lalapan segar.',
    23000,
    '[{"group":"Potongan Ayam","required":true,"options":[{"label":"Paha","priceDelta":0},{"label":"Dada","priceDelta":0}]},{"group":"Pilihan Nasi","required":true,"options":[{"label":"Nasi Uduk","priceDelta":0},{"label":"Nasi Putih","priceDelta":0}]}]'::jsonb,
    'Favorit',
    true,
    20
  ),
  (
    'paket-bebek',
    'Paket Bebek Goreng + Nasi',
    'paket-nasi',
    'Bebek goreng empuk berbumbu + Nasi Uduk atau Nasi Putih + Sambal Terasi Uleg Dadakan + Lalapan segar.',
    33000,
    '[{"group":"Pilihan Nasi","required":true,"options":[{"label":"Nasi Uduk","priceDelta":0},{"label":"Nasi Putih","priceDelta":0}]}]'::jsonb,
    'Spesial',
    true,
    30
  ),
  (
    'lele-saja',
    'Pecel Lele (Lauk Saja)',
    'lauk-saja',
    'Lele goreng juara tanpa nasi. Sudah termasuk Sambal Terasi Uleg Dadakan & Lalapan segar.',
    15000,
    '[]'::jsonb,
    NULL,
    false,
    40
  ),
  (
    'ayam-saja',
    'Pecel Ayam Potong 4 (Lauk Saja)',
    'lauk-saja',
    'Ayam goreng potong 4 tanpa nasi. Pilih Paha atau Dada, sudah termasuk Sambal & Lalapan.',
    18000,
    '[{"group":"Potongan Ayam","required":true,"options":[{"label":"Paha","priceDelta":0},{"label":"Dada","priceDelta":0}]}]'::jsonb,
    NULL,
    false,
    50
  ),
  (
    'bebek-saja',
    'Bebek Goreng (Lauk Saja)',
    'lauk-saja',
    'Bebek goreng empuk tanpa nasi. Sudah termasuk Sambal Terasi Uleg Dadakan & Lalapan segar.',
    28000,
    '[]'::jsonb,
    NULL,
    false,
    60
  ),
  (
    'tahu-goreng',
    'Tahu Goreng',
    'tambahan',
    'Per potong, digoreng hangat.',
    1000,
    '[]'::jsonb,
    NULL,
    false,
    70
  ),
  (
    'tempe-goreng',
    'Tempe Goreng',
    'tambahan',
    'Per potong, digoreng hangat.',
    1000,
    '[]'::jsonb,
    NULL,
    false,
    80
  ),
  (
    'usus-goreng',
    'Usus Goreng',
    'tambahan',
    'Usus goreng garing berbumbu. Pilih porsi Kecil, Sedang, atau Besar.',
    3000,
    '[{"group":"Ukuran Porsi","required":true,"options":[{"label":"Kecil","priceDelta":0},{"label":"Sedang","priceDelta":1000},{"label":"Besar","priceDelta":2000}]}]'::jsonb,
    NULL,
    true,
    90
  ),
  (
    'ati-ampela',
    'Ati Ampela Goreng',
    'tambahan',
    'Per tusuk atau potong, gurih empuk.',
    3000,
    '[]'::jsonb,
    NULL,
    false,
    100
  ),
  (
    'kepala-ayam',
    'Kepala Ayam Goreng',
    'tambahan',
    'Per potong, digoreng garing berbumbu.',
    3000,
    '[]'::jsonb,
    NULL,
    false,
    110
  ),
  (
    'kepala-bebek',
    'Kepala Bebek Goreng',
    'tambahan',
    'Per potong, gurih mantap.',
    6000,
    '[]'::jsonb,
    NULL,
    true,
    120
  ),
  (
    'kol-goreng',
    'Kol Goreng',
    'tambahan',
    'Kol goreng renyah manis cocok dengan sambal terasi.',
    4000,
    '[]'::jsonb,
    NULL,
    false,
    130
  ),
  (
    'nasi-uduk',
    'Nasi Uduk',
    'tambahan',
    'Nasi uduk hangat, pulen, harum rempah dengan taburan bawang goreng.',
    5000,
    '[]'::jsonb,
    NULL,
    false,
    140
  ),
  (
    'nasi-putih',
    'Nasi Putih',
    'tambahan',
    'Nasi putih pulen hangat.',
    5000,
    '[]'::jsonb,
    NULL,
    false,
    150
  ),
  (
    'sambal-terasi',
    'Tambah Sambal Terasi',
    'tambahan',
    'Sambal terasi uleg dadakan ekstra.',
    3000,
    '[]'::jsonb,
    NULL,
    false,
    160
  ),
  (
    'sambal-lalapan',
    'Tambah Sambal + Lalapan',
    'tambahan',
    'Sambal terasi uleg dadakan + kemangi, timun, dan kol segar.',
    4000,
    '[]'::jsonb,
    NULL,
    false,
    170
  ),
  (
    'es-teh-tawar',
    'Es Teh Tawar',
    'minuman',
    'Teh tawar segar dingin atau hangat.',
    2000,
    '[{"group":"Penyajian","required":true,"options":[{"label":"Dingin (Es)","priceDelta":0},{"label":"Hangat","priceDelta":0}]}]'::jsonb,
    NULL,
    false,
    180
  ),
  (
    'es-teh-manis',
    'Es Teh Manis',
    'minuman',
    'Es teh manis pas segar atau hangat.',
    4000,
    '[{"group":"Penyajian","required":true,"options":[{"label":"Dingin (Es)","priceDelta":0},{"label":"Hangat","priceDelta":0}]}]'::jsonb,
    NULL,
    true,
    190
  ),
  (
    'es-jeruk',
    'Es Jeruk',
    'minuman',
    'Perasan jeruk asli dingin atau hangat.',
    5000,
    '[{"group":"Penyajian","required":true,"options":[{"label":"Dingin (Es)","priceDelta":0},{"label":"Hangat","priceDelta":0}]}]'::jsonb,
    NULL,
    false,
    200
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.rewards (slug, title, description, points_cost, approx_value_idr, sort_order)
VALUES
  ('gratis-es-teh-manis', 'Gratis Es Teh Manis', 'Segelas Es Teh Manis dingin atau hangat langsung dari warung.', 10, 4000, 10),
  ('gratis-tahu-tempe', 'Gratis 2 Tahu + 2 Tempe Goreng', '2 potong tahu dan 2 potong tempe goreng hangat.', 10, 4000, 20),
  ('gratis-es-jeruk', 'Gratis Es Jeruk', 'Perasan jeruk segar dingin atau hangat.', 15, 5000, 30),
  ('gratis-nasi', 'Gratis Nasi Uduk / Nasi Putih', 'Satu porsi Nasi Uduk harum atau Nasi Putih hangat.', 15, 5000, 40),
  ('gratis-kepala-bebek', 'Gratis Kepala Bebek Goreng', 'Satu potong Kepala Bebek Goreng berbumbu.', 20, 6000, 50),
  ('gratis-ati-ampela-es-teh', 'Gratis Ati Ampela + Es Teh Manis', 'Ati Ampela goreng gurih ditambah segelas Es Teh Manis.', 20, 7000, 60),
  ('gratis-lauk-pecel-lele', 'Gratis Lauk Pecel Lele + Sambal & Lalapan', 'Satu porsi lele goreng juara lengkap dengan sambal uleg & lalapan.', 45, 15000, 70),
  ('gratis-paket-pecel-lele', 'Gratis Paket Pecel Lele + Nasi Uduk / Putih', 'Paket lengkap Pecel Lele + Nasi + Sambal Terasi & Lalapan.', 60, 20000, 80),
  ('gratis-paket-pecel-ayam', 'Gratis Paket Pecel Ayam (Paha/Dada) + Nasi', 'Paket lengkap Pecel Ayam potong 4 + Nasi + Sambal & Lalapan.', 70, 23000, 90),
  ('gratis-paket-bebek', 'Gratis Paket Bebek Goreng + Nasi Uduk / Putih', 'Paket spesial Bebek Goreng empuk + Nasi + Sambal & Lalapan.', 100, 33000, 100)
ON CONFLICT (slug) DO NOTHING;
