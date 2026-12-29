import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { getAdminSupabaseClient } from './supabase/admin';
import { isSupabaseAdminConfigured } from './supabase/config';
import { getExistingLocalMenuImages, getLocalQrisImageSrc } from './local-images';
import { normalizePhoneID } from './format';
import { computeMenuVariantDelta } from './plate-customizer';
import { calculateEarnedPoints } from './points';
import { formatTableLabel, normalizeTableCode } from './tables';
import {
  DEFAULT_STORE_SETTINGS,
  LOCAL_MENU_IMAGE_MAP,
  SEED_MENUS,
  SEED_REWARDS,
} from './seed-data';
import type {
  ClaimStatus,
  MenuCategory,
  MenuItem,
  MenuVariantGroup,
  Order,
  OrderItem,
  OrderStatus,
  OrderType,
  PaymentMethod,
  PointLedgerEntry,
  RedemptionClaim,
  RewardItem,
  StaffUser,
  StoreSettings,
  Member,
} from './types';

export class StoreError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

interface LocalDevState {
  settings: StoreSettings;
  menus: MenuItem[];
  rewards: RewardItem[];
  members: Member[];
  ledger: PointLedgerEntry[];
  claims: RedemptionClaim[];
  orders: Order[];
}

const LOCAL_STORE_PATH =
  process.env.VERCEL === '1'
    ? path.join(os.tmpdir(), 'smk-local-dev-store.json')
    : path.join(process.cwd(), '.local-dev-store.json');

const globalForStore = globalThis as unknown as { __smkLocalState?: LocalDevState };

// shortcut: JSON/memory dev store is used only when Supabase env vars are absent; Supabase Postgres + RPC runs automatically once configured
function readLocalState(): LocalDevState {
  if (globalForStore.__smkLocalState) {
    return globalForStore.__smkLocalState;
  }
  try {
    if (fs.existsSync(LOCAL_STORE_PATH)) {
      const raw = fs.readFileSync(LOCAL_STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as LocalDevState;
      globalForStore.__smkLocalState = parsed;
      return parsed;
    }
  } catch {
    // Recreate clean state if corrupted
  }
  const initial: LocalDevState = {
    settings: { ...DEFAULT_STORE_SETTINGS },
    menus: SEED_MENUS.map((m) => ({ ...m })),
    rewards: SEED_REWARDS.map((r) => ({ ...r })),
    members: [],
    ledger: [],
    claims: [],
    orders: [],
  };
  writeLocalState(initial);
  return initial;
}

function writeLocalState(state: LocalDevState): void {
  globalForStore.__smkLocalState = state;
  try {
    fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Serverless read-only filesystems stay backed by in-memory state until Supabase is configured
  }
}

function randomDigits(len: number): string {
  const max = 10 ** len;
  return String(crypto.randomInt(0, max)).padStart(len, '0');
}

function resolveMenuImage(menu: MenuItem, existingFiles: Set<string>): MenuItem {
  const mappedFile = LOCAL_MENU_IMAGE_MAP[menu.slug];
  const preferredFile =
    (menu.localImageFile && existingFiles.has(menu.localImageFile) ? menu.localImageFile : null) ||
    (mappedFile && existingFiles.has(mappedFile) ? mappedFile : null) ||
    (existingFiles.has(`${menu.slug}.jpg`) ? `${menu.slug}.jpg` : null);
  const localFile = preferredFile || menu.localImageFile || mappedFile || `${menu.slug}.jpg`;
  if (menu.imageUrl) {
    return { ...menu, localImageFile: localFile };
  }
  if (preferredFile) {
    return { ...menu, localImageFile: preferredFile, imageUrl: `/images/menu/${preferredFile}` };
  }
  return { ...menu, localImageFile: localFile };
}

function mapDbMenu(row: Record<string, unknown>, existingFiles: Set<string>): MenuItem {
  const slug = String(row.slug);
  const base: MenuItem = {
    id: String(row.id),
    slug,
    name: String(row.name),
    category: row.category as MenuCategory,
    description: String(row.description ?? ''),
    priceIdr: Number(row.price_idr),
    variants: Array.isArray(row.variants_json) ? (row.variants_json as MenuVariantGroup[]) : [],
    imageUrl: row.image_url ? String(row.image_url) : null,
    localImageFile: LOCAL_MENU_IMAGE_MAP[slug] || `${slug}.jpg`,
    badge: row.badge ? String(row.badge) : null,
    isAvailable: Boolean(row.is_available),
    isFeatured: Boolean(row.is_featured),
    sortOrder: Number(row.sort_order ?? 100),
  };
  return resolveMenuImage(base, existingFiles);
}

function mapDbReward(row: Record<string, unknown>): RewardItem {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    description: String(row.description ?? ''),
    pointsCost: Number(row.points_cost),
    approxValueIdr: Number(row.approx_value_idr ?? 0),
    imageUrl: row.image_url ? String(row.image_url) : null,
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order ?? 100),
  };
}

function mapDbMember(row: Record<string, unknown>): Member {
  return {
    id: String(row.id),
    phone: String(row.phone),
    fullName: String(row.full_name),
    memberCode: String(row.member_code),
    pointsBalance: Number(row.points_balance ?? 0),
    createdAt: String(row.created_at),
  };
}

function mapDbLedger(row: Record<string, unknown>): PointLedgerEntry {
  return {
    id: String(row.id),
    memberId: String(row.member_id),
    deltaPoints: Number(row.delta_points),
    entryType: row.entry_type as PointLedgerEntry['entryType'],
    purchaseAmountIdr: Number(row.purchase_amount_idr ?? 0),
    paymentMethod: (row.payment_method as PaymentMethod | null) ?? null,
    orderId: row.order_id ? String(row.order_id) : null,
    claimId: row.claim_id ? String(row.claim_id) : null,
    note: String(row.note ?? ''),
    createdAt: String(row.created_at),
  };
}

function computeVariantPriceDelta(menu: MenuItem, variantLabel: string): number {
  return computeMenuVariantDelta(menu, variantLabel);
}

const CATALOG_CACHE_TTL_MS = 60_000;

interface CatalogCacheBox {
  menus?: { data: MenuItem[]; expiresAt: number };
  rewardsAll?: { data: RewardItem[]; expiresAt: number };
  rewardsActive?: { data: RewardItem[]; expiresAt: number };
  settings?: { data: StoreSettings; expiresAt: number };
}

const globalForCatalogCache = globalThis as unknown as { __smkCatalogCache?: CatalogCacheBox };

function getCatalogCache(): CatalogCacheBox {
  if (!globalForCatalogCache.__smkCatalogCache) {
    globalForCatalogCache.__smkCatalogCache = {};
  }
  return globalForCatalogCache.__smkCatalogCache;
}

export function invalidateCatalogCache(): void {
  globalForCatalogCache.__smkCatalogCache = {};
}

export async function getMenus(): Promise<MenuItem[]> {
  const existingFiles = getExistingLocalMenuImages();
  const db = getAdminSupabaseClient();
  if (!db) {
    const state = readLocalState();
    return [...state.menus]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((m) => resolveMenuImage(m, existingFiles));
  }

  const cache = getCatalogCache();
  if (cache.menus && cache.menus.expiresAt > Date.now()) {
    return cache.menus.data;
  }

  const { data, error } = await db
    .from('menus')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error || !data || data.length === 0) {
    return SEED_MENUS.map((m) => resolveMenuImage(m, existingFiles));
  }
  const mapped = data.map((row) => mapDbMenu(row as Record<string, unknown>, existingFiles));
  cache.menus = { data: mapped, expiresAt: Date.now() + CATALOG_CACHE_TTL_MS };
  return mapped;
}

export async function getRewards(includeInactive = false): Promise<RewardItem[]> {
  const db = getAdminSupabaseClient();
  if (!db) {
    const state = readLocalState();
    return [...state.rewards]
      .filter((r) => includeInactive || r.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  const cache = getCatalogCache();
  const cached = includeInactive ? cache.rewardsAll : cache.rewardsActive;
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  let query = db.from('rewards').select('*').order('sort_order', { ascending: true });
  if (!includeInactive) {
    query = query.eq('is_active', true);
  }
  const { data, error } = await query;
  if (error || !data || data.length === 0) {
    return SEED_REWARDS.filter((r) => includeInactive || r.isActive);
  }
  const mapped = data.map((row) => mapDbReward(row as Record<string, unknown>));
  const entry = { data: mapped, expiresAt: Date.now() + CATALOG_CACHE_TTL_MS };
  if (includeInactive) cache.rewardsAll = entry;
  else cache.rewardsActive = entry;
  return mapped;
}

export async function getStoreSettings(): Promise<StoreSettings> {
  const localQris = getLocalQrisImageSrc();
  const db = getAdminSupabaseClient();
  if (!db) {
    const state = readLocalState();
    return {
      ...state.settings,
      qrisImageUrl: state.settings.qrisImageUrl || localQris,
    };
  }

  const cache = getCatalogCache();
  if (cache.settings && cache.settings.expiresAt > Date.now()) {
    return cache.settings.data;
  }

  const { data } = await db.from('store_settings').select('*').eq('id', 1).maybeSingle();
  if (!data) {
    return { ...DEFAULT_STORE_SETTINGS, qrisImageUrl: localQris };
  }
  const mapped: StoreSettings = {
    pointUnitIdr: Number(data.point_unit_idr ?? 5000),
    qrisBonusEnabled: Boolean(data.qris_bonus_enabled ?? true),
    qrisBonusPoints: Number(data.qris_bonus_points ?? 1),
    qrisBonusMinIdr: Number(data.qris_bonus_min_idr ?? 20000),
    qrisImageUrl: data.qris_image_url ? String(data.qris_image_url) : localQris,
    whatsappNumber: data.whatsapp_number
      ? String(data.whatsapp_number)
      : process.env.NEXT_PUBLIC_WARUNG_WA_NUMBER || null,
    totalTables: Number(data.total_tables ?? 9),
  };
  cache.settings = { data: mapped, expiresAt: Date.now() + CATALOG_CACHE_TTL_MS };
  return mapped;
}

export async function authenticateOrRegisterMember(
  canonicalPhone: string,
  fullNameInput: string
): Promise<{ member: Member; isNew: boolean }> {
  const cleanName = fullNameInput.trim();
  const db = getAdminSupabaseClient();

  if (!db) {
    const state = readLocalState();
    const existing = state.members.find((m) => m.phone === canonicalPhone);
    if (existing) {
      return { member: existing, isNew: false };
    }
    if (cleanName.length < 2) {
      throw new StoreError('Masukkan nama lengkap atau panggilan (minimal 2 huruf).', 400);
    }
    let memberCode = `SMK-${randomDigits(4)}`;
    while (state.members.some((m) => m.memberCode === memberCode)) {
      memberCode = `SMK-${randomDigits(4)}`;
    }
    const created: Member = {
      id: crypto.randomUUID(),
      phone: canonicalPhone,
      fullName: cleanName,
      memberCode,
      pointsBalance: 0,
      createdAt: new Date().toISOString(),
    };
    state.members.push(created);
    writeLocalState(state);
    return { member: created, isNew: true };
  }

  const { data: existing } = await db
    .from('members')
    .select('*')
    .eq('phone', canonicalPhone)
    .maybeSingle();

  if (existing) {
    return { member: mapDbMember(existing as Record<string, unknown>), isNew: false };
  }

  if (cleanName.length < 2) {
    throw new StoreError('Masukkan nama lengkap atau panggilan (minimal 2 huruf).', 400);
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const memberCode = `SMK-${randomDigits(4)}`;
    const { data: inserted, error } = await db
      .from('members')
      .insert({
        phone: canonicalPhone,
        full_name: cleanName,
        member_code: memberCode,
      })
      .select('*')
      .single();

    if (!error && inserted) {
      return { member: mapDbMember(inserted as Record<string, unknown>), isNew: true };
    }
    if (error && !error.message.toLowerCase().includes('member_code')) {
      throw new StoreError('Gagal mendaftarkan member. Silakan coba lagi.', 500);
    }
  }
  throw new StoreError('Gagal membuat kode member unik. Coba lagi sebentar.', 500);
}

export async function getMemberById(memberId: string): Promise<Member | null> {
  const db = getAdminSupabaseClient();
  if (!db) {
    const state = readLocalState();
    return state.members.find((m) => m.id === memberId) ?? null;
  }

  const { data } = await db.from('members').select('*').eq('id', memberId).maybeSingle();
  return data ? mapDbMember(data as Record<string, unknown>) : null;
}

export async function getMemberDashboard(memberId: string): Promise<{
  member: Member;
  ledger: PointLedgerEntry[];
  activeClaim: RedemptionClaim | null;
} | null> {
  const db = getAdminSupabaseClient();
  const nowIso = new Date().toISOString();

  if (!db) {
    const state = readLocalState();
    const member = state.members.find((m) => m.id === memberId);
    if (!member) return null;

    let changed = false;
    for (const c of state.claims) {
      if (c.memberId === memberId && c.status === 'pending' && c.expiresAt <= nowIso) {
        c.status = 'expired';
        changed = true;
      }
    }
    if (changed) writeLocalState(state);

    const ledger = state.ledger
      .filter((l) => l.memberId === memberId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 30);

    const activeClaim =
      state.claims.find(
        (c) => c.memberId === memberId && c.status === 'pending' && c.expiresAt > nowIso
      ) ?? null;

    return { member, ledger, activeClaim };
  }

  const { data: memberRow } = await db.from('members').select('*').eq('id', memberId).maybeSingle();
  if (!memberRow) return null;

  await db
    .from('redemption_claims')
    .update({ status: 'expired' })
    .eq('member_id', memberId)
    .eq('status', 'pending')
    .lte('expires_at', nowIso);

  const [{ data: ledgerRows }, { data: claimRow }] = await Promise.all([
    db
      .from('point_ledger')
      .select('*')
      .eq('member_id', memberId)
      .order('created_at', { ascending: false })
      .limit(30),
    db
      .from('redemption_claims')
      .select('*, rewards(title)')
      .eq('member_id', memberId)
      .eq('status', 'pending')
      .gt('expires_at', nowIso)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const activeClaim: RedemptionClaim | null = claimRow
    ? {
        id: String(claimRow.id),
        claimCode: String(claimRow.claim_code),
        memberId: String(claimRow.member_id),
        rewardId: String(claimRow.reward_id),
        rewardTitle:
          (claimRow.rewards as { title?: string } | null)?.title ?? 'Menu Hadiah Poin',
        pointsCostSnapshot: Number(claimRow.points_cost_snapshot),
        status: claimRow.status as ClaimStatus,
        expiresAt: String(claimRow.expires_at),
        verifiedAt: claimRow.verified_at ? String(claimRow.verified_at) : null,
        createdAt: String(claimRow.created_at),
      }
    : null;

  return {
    member: mapDbMember(memberRow as Record<string, unknown>),
    ledger: (ledgerRows ?? []).map((r) => mapDbLedger(r as Record<string, unknown>)),
    activeClaim,
  };
}

export async function createRedemptionClaim(
  memberId: string,
  rewardId: string
): Promise<RedemptionClaim> {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const expiresAt = new Date(now + 10 * 60_000).toISOString();
  const db = getAdminSupabaseClient();

  if (!db) {
    const state = readLocalState();
    const member = state.members.find((m) => m.id === memberId);
    if (!member) throw new StoreError('Sesi member tidak ditemukan.', 401);

    for (const c of state.claims) {
      if (c.memberId === memberId && c.status === 'pending' && c.expiresAt <= nowIso) {
        c.status = 'expired';
      }
    }

    const existingActive = state.claims.find(
      (c) => c.memberId === memberId && c.status === 'pending' && c.expiresAt > nowIso
    );
    if (existingActive) {
      throw new StoreError(
        `Masih ada voucher aktif (${existingActive.claimCode}). Tunjukkan ke kasir atau batalkan dulu.`,
        409
      );
    }

    const reward = state.rewards.find((r) => r.id === rewardId && r.isActive);
    if (!reward) throw new StoreError('Menu hadiah tidak tersedia.', 404);

    if (member.pointsBalance < reward.pointsCost) {
      const shortage = reward.pointsCost - member.pointsBalance;
      throw new StoreError(
        `Poin belum cukup. Kurang ${shortage} poin lagi untuk menukar menu ini.`,
        400
      );
    }

    let claimCode = `MK-${randomDigits(4)}`;
    while (state.claims.some((c) => c.claimCode === claimCode)) {
      claimCode = `MK-${randomDigits(4)}`;
    }

    const claim: RedemptionClaim = {
      id: crypto.randomUUID(),
      claimCode,
      memberId: member.id,
      rewardId: reward.id,
      rewardTitle: reward.title,
      pointsCostSnapshot: reward.pointsCost,
      status: 'pending',
      expiresAt,
      verifiedAt: null,
      createdAt: nowIso,
      memberName: member.fullName,
      memberPhone: member.phone,
      memberCode: member.memberCode,
      memberBalance: member.pointsBalance,
    };

    state.claims.unshift(claim);
    writeLocalState(state);
    return claim;
  }

  const [{ data: memberRow }, { data: rewardRow }] = await Promise.all([
    db.from('members').select('*').eq('id', memberId).maybeSingle(),
    db.from('rewards').select('*').eq('id', rewardId).eq('is_active', true).maybeSingle(),
  ]);

  if (!memberRow) throw new StoreError('Sesi member tidak ditemukan.', 401);
  if (!rewardRow) throw new StoreError('Menu hadiah tidak tersedia.', 404);

  await db
    .from('redemption_claims')
    .update({ status: 'expired' })
    .eq('member_id', memberId)
    .eq('status', 'pending')
    .lte('expires_at', nowIso);

  const { data: activeExisting } = await db
    .from('redemption_claims')
    .select('claim_code')
    .eq('member_id', memberId)
    .eq('status', 'pending')
    .gt('expires_at', nowIso)
    .maybeSingle();

  if (activeExisting) {
    throw new StoreError(
      `Masih ada voucher aktif (${activeExisting.claim_code}). Tunjukkan ke kasir atau batalkan dulu.`,
      409
    );
  }

  const pointsCost = Number(rewardRow.points_cost);
  const balance = Number(memberRow.points_balance);
  if (balance < pointsCost) {
    throw new StoreError(
      `Poin belum cukup. Kurang ${pointsCost - balance} poin lagi untuk menukar menu ini.`,
      400
    );
  }

  const claimCode = `MK-${randomDigits(4)}`;
  const { data: inserted, error } = await db
    .from('redemption_claims')
    .insert({
      claim_code: claimCode,
      member_id: memberId,
      reward_id: rewardId,
      points_cost_snapshot: pointsCost,
      status: 'pending',
      expires_at: expiresAt,
    })
    .select('*')
    .single();

  if (error || !inserted) {
    throw new StoreError('Gagal membuat voucher klaim. Silakan coba lagi.', 500);
  }

  return {
    id: String(inserted.id),
    claimCode: String(inserted.claim_code),
    memberId: String(inserted.member_id),
    rewardId: String(inserted.reward_id),
    rewardTitle: String(rewardRow.title),
    pointsCostSnapshot: Number(inserted.points_cost_snapshot),
    status: inserted.status as ClaimStatus,
    expiresAt: String(inserted.expires_at),
    verifiedAt: null,
    createdAt: String(inserted.created_at),
  };
}

export async function cancelRedemptionClaim(memberId: string, claimId: string): Promise<void> {
  const db = getAdminSupabaseClient();
  if (!db) {
    const state = readLocalState();
    const claim = state.claims.find(
      (c) => c.id === claimId && c.memberId === memberId && c.status === 'pending'
    );
    if (!claim) {
      throw new StoreError('Voucher klaim aktif tidak ditemukan.', 404);
    }
    claim.status = 'cancelled';
    writeLocalState(state);
    return;
  }

  const { data, error } = await db
    .from('redemption_claims')
    .update({ status: 'cancelled' })
    .eq('id', claimId)
    .eq('member_id', memberId)
    .eq('status', 'pending')
    .select('id')
    .maybeSingle();

  if (error || !data) {
    throw new StoreError('Voucher klaim aktif tidak ditemukan.', 404);
  }
}

export async function searchMembers(query: string): Promise<Member[]> {
  const clean = query.trim();
  const normalizedPhone = normalizePhoneID(clean);
  const db = getAdminSupabaseClient();

  if (!db) {
    const state = readLocalState();
    if (!clean) return state.members.slice(0, 10);
    const lower = clean.toLowerCase();
    return state.members
      .filter(
        (m) =>
          m.memberCode.toLowerCase() === lower ||
          m.phone === normalizedPhone ||
          m.phone.includes(clean.replace(/\D/g, '') || '__none__') ||
          m.fullName.toLowerCase().includes(lower)
      )
      .slice(0, 10);
  }

  if (!clean) {
    const { data } = await db
      .from('members')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);
    return (data ?? []).map((r) => mapDbMember(r as Record<string, unknown>));
  }

  if (/^SMK-\d{4}$/i.test(clean)) {
    const { data } = await db
      .from('members')
      .select('*')
      .ilike('member_code', clean)
      .limit(5);
    return (data ?? []).map((r) => mapDbMember(r as Record<string, unknown>));
  }

  if (normalizedPhone) {
    const { data } = await db.from('members').select('*').eq('phone', normalizedPhone).limit(5);
    return (data ?? []).map((r) => mapDbMember(r as Record<string, unknown>));
  }

  const digits = clean.replace(/\D/g, '');
  const filter = digits
    ? `full_name.ilike.%${clean}%,phone.ilike.%${digits}%,member_code.ilike.%${clean}%`
    : `full_name.ilike.%${clean}%,member_code.ilike.%${clean}%`;

  const { data } = await db.from('members').select('*').or(filter).limit(10);
  return (data ?? []).map((r) => mapDbMember(r as Record<string, unknown>));
}

export async function earnPointsForMember(params: {
  memberId: string;
  amountIdr: number;
  paymentMethod: PaymentMethod;
  staffId: string;
  orderId?: string | null;
  note?: string;
}): Promise<{ earnedPoints: number; bonusPoints: number; newBalance: number }> {
  const db = getAdminSupabaseClient();

  if (!db) {
    const state = readLocalState();
    const member = state.members.find((m) => m.id === params.memberId);
    if (!member) throw new StoreError('Data member tidak ditemukan.', 404);

    if (params.orderId) {
      const ord = state.orders.find((o) => o.id === params.orderId);
      if (!ord) throw new StoreError('Pesanan tidak ditemukan.', 404);
      if (ord.pointsAwarded) {
        throw new StoreError('Poin untuk pesanan ini sudah pernah dicatat.', 409);
      }
      ord.pointsAwarded = true;
    }

    const calc = calculateEarnedPoints(params.amountIdr, params.paymentMethod, state.settings);
    if (calc.totalPoints <= 0) {
      throw new StoreError(
        `Minimal belanja Rp ${state.settings.pointUnitIdr.toLocaleString('id-ID')} untuk mendapat 1 poin.`,
        400
      );
    }

    member.pointsBalance += calc.totalPoints;
    state.ledger.unshift({
      id: crypto.randomUUID(),
      memberId: member.id,
      deltaPoints: calc.totalPoints,
      entryType: params.paymentMethod === 'qris' ? 'earn_qris' : 'earn_tunai',
      purchaseAmountIdr: params.amountIdr,
      paymentMethod: params.paymentMethod,
      orderId: params.orderId ?? null,
      claimId: null,
      note:
        params.note?.trim() ||
        (params.paymentMethod === 'qris'
          ? 'Belanja via QRIS Warung'
          : 'Belanja Tunai di Kasir'),
      createdAt: new Date().toISOString(),
    });
    writeLocalState(state);
    return {
      earnedPoints: calc.totalPoints,
      bonusPoints: calc.bonusPoints,
      newBalance: member.pointsBalance,
    };
  }

  const { data, error } = await db.rpc('earn_member_points', {
    p_member_id: params.memberId,
    p_amount_idr: params.amountIdr,
    p_payment_method: params.paymentMethod,
    p_staff_id: params.staffId,
    p_order_id: params.orderId ?? null,
    p_note: params.note ?? '',
  });

  if (error) {
    const msg = error.message;
    if (msg.includes('MEMBER_NOT_FOUND')) throw new StoreError('Data member tidak ditemukan.', 404);
    if (msg.includes('ALREADY_AWARDED'))
      throw new StoreError('Poin untuk pesanan ini sudah dicatat.', 409);
    if (msg.includes('MIN_AMOUNT'))
      throw new StoreError('Nominal belanja belum memenuhi minimal 1 poin.', 400);
    throw new StoreError(msg, 400);
  }

  const result = data as {
    earned_points: number;
    bonus_points: number;
    new_balance: number;
  };
  return {
    earnedPoints: Number(result.earned_points),
    bonusPoints: Number(result.bonus_points ?? 0),
    newBalance: Number(result.new_balance),
  };
}

export async function listPendingClaims(): Promise<RedemptionClaim[]> {
  const nowIso = new Date().toISOString();
  const db = getAdminSupabaseClient();

  if (!db) {
    const state = readLocalState();
    let changed = false;
    for (const c of state.claims) {
      if (c.status === 'pending' && c.expiresAt <= nowIso) {
        c.status = 'expired';
        changed = true;
      }
    }
    if (changed) writeLocalState(state);

    return state.claims
      .filter((c) => c.status === 'pending' && c.expiresAt > nowIso)
      .map((c) => {
        const member = state.members.find((m) => m.id === c.memberId);
        return {
          ...c,
          memberName: member?.fullName ?? c.memberName,
          memberPhone: member?.phone ?? c.memberPhone,
          memberCode: member?.memberCode ?? c.memberCode,
          memberBalance: member?.pointsBalance ?? c.memberBalance,
        };
      });
  }

  await db
    .from('redemption_claims')
    .update({ status: 'expired' })
    .eq('status', 'pending')
    .lte('expires_at', nowIso);

  const { data } = await db
    .from('redemption_claims')
    .select('*, members(full_name, phone, member_code, points_balance), rewards(title)')
    .eq('status', 'pending')
    .gt('expires_at', nowIso)
    .order('created_at', { ascending: false })
    .limit(25);

  return (data ?? []).map((row) => {
    const m = row.members as {
      full_name?: string;
      phone?: string;
      member_code?: string;
      points_balance?: number;
    } | null;
    const rw = row.rewards as { title?: string } | null;
    return {
      id: String(row.id),
      claimCode: String(row.claim_code),
      memberId: String(row.member_id),
      rewardId: String(row.reward_id),
      rewardTitle: rw?.title ?? 'Menu Hadiah',
      pointsCostSnapshot: Number(row.points_cost_snapshot),
      status: row.status as ClaimStatus,
      expiresAt: String(row.expires_at),
      verifiedAt: row.verified_at ? String(row.verified_at) : null,
      createdAt: String(row.created_at),
      memberName: m?.full_name,
      memberPhone: m?.phone,
      memberCode: m?.member_code,
      memberBalance: m?.points_balance,
    };
  });
}

export async function lookupClaimByCode(code: string): Promise<RedemptionClaim> {
  const cleanCode = code.trim().toUpperCase();
  const nowIso = new Date().toISOString();
  const db = getAdminSupabaseClient();

  if (!db) {
    const state = readLocalState();
    const claim = state.claims.find((c) => c.claimCode.toUpperCase() === cleanCode);
    if (!claim) throw new StoreError('Kode klaim tidak ditemukan.', 404);
    if (claim.status === 'pending' && claim.expiresAt <= nowIso) {
      claim.status = 'expired';
      writeLocalState(state);
      throw new StoreError(
        'Kode klaim sudah lewat batas waktu 10 menit. Minta pelanggan buat klaim baru.',
        410
      );
    }
    if (claim.status !== 'pending') {
      throw new StoreError(
        `Kode klaim ini sudah tidak aktif (status: ${claim.status}).`,
        410
      );
    }
    const member = state.members.find((m) => m.id === claim.memberId);
    return {
      ...claim,
      memberName: member?.fullName ?? claim.memberName,
      memberPhone: member?.phone ?? claim.memberPhone,
      memberCode: member?.memberCode ?? claim.memberCode,
      memberBalance: member?.pointsBalance ?? 0,
    };
  }

  const { data: row } = await db
    .from('redemption_claims')
    .select('*, members(full_name, phone, member_code, points_balance), rewards(title)')
    .ilike('claim_code', cleanCode)
    .maybeSingle();

  if (!row) throw new StoreError('Kode klaim tidak ditemukan.', 404);

  if (row.status === 'pending' && String(row.expires_at) <= nowIso) {
    await db.from('redemption_claims').update({ status: 'expired' }).eq('id', row.id);
    throw new StoreError(
      'Kode klaim sudah lewat batas waktu 10 menit. Minta pelanggan buat klaim baru.',
      410
    );
  }
  if (row.status !== 'pending') {
    throw new StoreError(`Kode klaim ini sudah tidak aktif (status: ${row.status}).`, 410);
  }

  const m = row.members as {
    full_name?: string;
    phone?: string;
    member_code?: string;
    points_balance?: number;
  } | null;
  const rw = row.rewards as { title?: string } | null;

  return {
    id: String(row.id),
    claimCode: String(row.claim_code),
    memberId: String(row.member_id),
    rewardId: String(row.reward_id),
    rewardTitle: rw?.title ?? 'Menu Hadiah',
    pointsCostSnapshot: Number(row.points_cost_snapshot),
    status: row.status as ClaimStatus,
    expiresAt: String(row.expires_at),
    verifiedAt: row.verified_at ? String(row.verified_at) : null,
    createdAt: String(row.created_at),
    memberName: m?.full_name,
    memberPhone: m?.phone,
    memberCode: m?.member_code,
    memberBalance: m?.points_balance ?? 0,
  };
}

export async function decideRedemptionClaim(
  claimCode: string,
  decision: 'approve' | 'reject',
  staffId: string
): Promise<{ status: ClaimStatus; remainingPoints?: number; deductedPoints?: number }> {
  const cleanCode = claimCode.trim().toUpperCase();
  const nowIso = new Date().toISOString();
  const db = getAdminSupabaseClient();

  if (!db) {
    const state = readLocalState();
    const claim = state.claims.find((c) => c.claimCode.toUpperCase() === cleanCode);
    if (!claim) throw new StoreError('Kode klaim tidak ditemukan.', 404);

    if (claim.status === 'pending' && claim.expiresAt <= nowIso) {
      claim.status = 'expired';
      writeLocalState(state);
      throw new StoreError('Kode klaim sudah lewat batas waktu 10 menit.', 410);
    }
    if (claim.status !== 'pending') {
      throw new StoreError(`Kode klaim sudah diproses (${claim.status}).`, 400);
    }

    if (decision === 'reject') {
      claim.status = 'rejected';
      claim.verifiedAt = nowIso;
      writeLocalState(state);
      return { status: 'rejected' };
    }

    const member = state.members.find((m) => m.id === claim.memberId);
    if (!member) throw new StoreError('Data member tidak ditemukan.', 404);
    if (member.pointsBalance < claim.pointsCostSnapshot) {
      throw new StoreError('Saldo poin member tidak mencukupi.', 400);
    }

    member.pointsBalance -= claim.pointsCostSnapshot;
    claim.status = 'completed';
    claim.verifiedAt = nowIso;
    state.ledger.unshift({
      id: crypto.randomUUID(),
      memberId: member.id,
      deltaPoints: -claim.pointsCostSnapshot,
      entryType: 'redeem',
      purchaseAmountIdr: 0,
      paymentMethod: null,
      orderId: null,
      claimId: claim.id,
      note: `Tukar poin: ${claim.rewardTitle}`,
      createdAt: nowIso,
    });
    writeLocalState(state);
    return {
      status: 'completed',
      remainingPoints: member.pointsBalance,
      deductedPoints: claim.pointsCostSnapshot,
    };
  }

  if (decision === 'reject') {
    const { data, error } = await db
      .from('redemption_claims')
      .update({ status: 'rejected', verified_by: staffId, verified_at: nowIso })
      .ilike('claim_code', cleanCode)
      .eq('status', 'pending')
      .select('id')
      .maybeSingle();

    if (error || !data) {
      throw new StoreError('Kode klaim tidak ditemukan atau sudah diproses.', 400);
    }
    return { status: 'rejected' };
  }

  const { data, error } = await db.rpc('approve_redemption_claim', {
    p_claim_code: cleanCode,
    p_staff_id: staffId,
  });

  if (error) {
    const msg = error.message;
    if (msg.includes('CLAIM_EXPIRED')) {
      throw new StoreError('Kode klaim sudah lewat batas waktu 10 menit.', 410);
    }
    if (msg.includes('CLAIM_NOT_FOUND')) {
      throw new StoreError('Kode klaim tidak ditemukan.', 404);
    }
    if (msg.includes('INSUFFICIENT_POINTS')) {
      throw new StoreError('Saldo poin member tidak mencukupi.', 400);
    }
    if (msg.includes('CLAIM_NOT_PENDING')) {
      throw new StoreError('Kode klaim sudah pernah dipakai atau dibatalkan.', 400);
    }
    throw new StoreError(msg, 400);
  }

  const result = data as { remaining_points: number; deducted_points: number };
  return {
    status: 'completed',
    remainingPoints: Number(result.remaining_points),
    deductedPoints: Number(result.deducted_points),
  };
}

export async function createOrder(
  input: {
    orderType: OrderType;
    tableNumber?: string | null;
    customerName: string;
    customerPhone?: string | null;
    paymentMethod: PaymentMethod;
    notes?: string;
    items: { menuId: string; variantLabel?: string; qty: number }[];
  },
  sessionMemberId: string | null
): Promise<Order> {
  const menus = await getMenus();
  const menuById = new Map(menus.map((m) => [m.id, m]));
  const normalizedPhone = input.customerPhone ? normalizePhoneID(input.customerPhone) : null;

  const preparedItems: Omit<OrderItem, 'id' | 'orderId'>[] = [];
  let totalIdr = 0;

  for (const reqItem of input.items) {
    const menu = menuById.get(reqItem.menuId);
    if (!menu) {
      throw new StoreError('Ada menu yang tidak ditemukan di daftar warung.', 400);
    }
    if (!menu.isAvailable) {
      throw new StoreError(`Maaf, ${menu.name} sedang habis saat ini.`, 400);
    }
    const variantLabel = reqItem.variantLabel?.trim() ?? '';
    const unitPriceIdr = Math.max(1000, menu.priceIdr + computeVariantPriceDelta(menu, variantLabel));
    const subtotalIdr = unitPriceIdr * reqItem.qty;
    totalIdr += subtotalIdr;
    preparedItems.push({
      menuId: menu.id,
      menuNameSnapshot: menu.name,
      variantLabel,
      unitPriceIdr,
      qty: reqItem.qty,
      subtotalIdr,
    });
  }

  if (input.orderType === 'meja' && !input.tableNumber?.trim()) {
    throw new StoreError('Pilih nomor meja terlebih dahulu.', 400);
  }

  const cleanTable =
    input.orderType === 'meja' ? normalizeTableCode(input.tableNumber) : null;
  const orderCode = `ORD-${randomDigits(4)}`;
  const nowIso = new Date().toISOString();
  const db = getAdminSupabaseClient();

  if (!db) {
    const state = readLocalState();
    let linkedMemberId = sessionMemberId;
    if (!linkedMemberId && normalizedPhone) {
      linkedMemberId = state.members.find((m) => m.phone === normalizedPhone)?.id ?? null;
    }

    const orderId = crypto.randomUUID();
    const items: OrderItem[] = preparedItems.map((it) => ({
      ...it,
      id: crypto.randomUUID(),
      orderId,
    }));

    const order: Order = {
      id: orderId,
      orderCode,
      orderType: input.orderType,
      tableNumber: cleanTable,
      memberId: linkedMemberId,
      customerName: input.customerName.trim(),
      customerPhone: normalizedPhone,
      paymentMethod: input.paymentMethod,
      status: 'baru',
      totalIdr,
      pointsAwarded: false,
      notes: input.notes?.trim() ?? '',
      createdAt: nowIso,
      items,
    };

    state.orders.unshift(order);
    writeLocalState(state);
    return order;
  }

  let linkedMemberId = sessionMemberId;
  if (!linkedMemberId && normalizedPhone) {
    const { data: memberMatch } = await db
      .from('members')
      .select('id')
      .eq('phone', normalizedPhone)
      .maybeSingle();
    linkedMemberId = memberMatch?.id ? String(memberMatch.id) : null;
  }

  const { data: insertedOrder, error: orderErr } = await db
    .from('orders')
    .insert({
      order_code: orderCode,
      order_type: input.orderType,
      table_number: cleanTable,
      member_id: linkedMemberId,
      customer_name: input.customerName.trim(),
      customer_phone: normalizedPhone,
      payment_method: input.paymentMethod,
      status: 'baru',
      total_idr: totalIdr,
      notes: input.notes?.trim() ?? '',
    })
    .select('*')
    .single();

  if (orderErr || !insertedOrder) {
    throw new StoreError('Gagal mengirim pesanan ke dapur. Coba lagi.', 500);
  }

  const orderId = String(insertedOrder.id);
  const { data: insertedItems, error: itemErr } = await db
    .from('order_items')
    .insert(
      preparedItems.map((it) => ({
        order_id: orderId,
        menu_id: it.menuId,
        menu_name_snapshot: it.menuNameSnapshot,
        variant_label: it.variantLabel,
        unit_price_idr: it.unitPriceIdr,
        qty: it.qty,
        subtotal_idr: it.subtotalIdr,
      }))
    )
    .select('*');

  if (itemErr) {
    throw new StoreError('Pesanan tercatat, namun rincian item gagal disimpan.', 500);
  }

  return {
    id: orderId,
    orderCode: String(insertedOrder.order_code),
    orderType: insertedOrder.order_type as OrderType,
    tableNumber: insertedOrder.table_number ? String(insertedOrder.table_number) : null,
    memberId: insertedOrder.member_id ? String(insertedOrder.member_id) : null,
    customerName: String(insertedOrder.customer_name),
    customerPhone: insertedOrder.customer_phone ? String(insertedOrder.customer_phone) : null,
    paymentMethod: insertedOrder.payment_method as PaymentMethod,
    status: insertedOrder.status as OrderStatus,
    totalIdr: Number(insertedOrder.total_idr),
    pointsAwarded: Boolean(insertedOrder.points_awarded),
    notes: String(insertedOrder.notes ?? ''),
    createdAt: String(insertedOrder.created_at),
    items: (insertedItems ?? []).map((row) => ({
      id: String(row.id),
      orderId: String(row.order_id),
      menuId: row.menu_id ? String(row.menu_id) : null,
      menuNameSnapshot: String(row.menu_name_snapshot),
      variantLabel: String(row.variant_label ?? ''),
      unitPriceIdr: Number(row.unit_price_idr),
      qty: Number(row.qty),
      subtotalIdr: Number(row.subtotal_idr),
    })),
  };
}

export async function getOrderByCode(orderCode: string): Promise<Order | null> {
  const clean = orderCode.trim().toUpperCase();
  const db = getAdminSupabaseClient();

  if (!db) {
    const state = readLocalState();
    return state.orders.find((o) => o.orderCode.toUpperCase() === clean) ?? null;
  }

  const { data: orderRow } = await db
    .from('orders')
    .select('*, order_items(*)')
    .ilike('order_code', clean)
    .maybeSingle();

  if (!orderRow) return null;
  const rawItems = Array.isArray(orderRow.order_items) ? orderRow.order_items : [];
  return {
    id: String(orderRow.id),
    orderCode: String(orderRow.order_code),
    orderType: orderRow.order_type as OrderType,
    tableNumber: orderRow.table_number ? String(orderRow.table_number) : null,
    memberId: orderRow.member_id ? String(orderRow.member_id) : null,
    customerName: String(orderRow.customer_name),
    customerPhone: orderRow.customer_phone ? String(orderRow.customer_phone) : null,
    paymentMethod: orderRow.payment_method as PaymentMethod,
    status: orderRow.status as OrderStatus,
    totalIdr: Number(orderRow.total_idr),
    pointsAwarded: Boolean(orderRow.points_awarded),
    notes: String(orderRow.notes ?? ''),
    createdAt: String(orderRow.created_at),
    items: rawItems.map((row: Record<string, unknown>) => ({
      id: String(row.id),
      orderId: String(row.order_id),
      menuId: row.menu_id ? String(row.menu_id) : null,
      menuNameSnapshot: String(row.menu_name_snapshot),
      variantLabel: String(row.variant_label ?? ''),
      unitPriceIdr: Number(row.unit_price_idr),
      qty: Number(row.qty),
      subtotalIdr: Number(row.subtotal_idr),
    })),
  };
}

export async function listOrders(statusFilter?: OrderStatus | 'semua'): Promise<Order[]> {
  const db = getAdminSupabaseClient();

  if (!db) {
    const state = readLocalState();
    return state.orders
      .filter((o) => !statusFilter || statusFilter === 'semua' || o.status === statusFilter)
      .slice(0, 60);
  }

  let query = db
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false })
    .limit(60);

  if (statusFilter && statusFilter !== 'semua') {
    query = query.eq('status', statusFilter);
  }

  const { data } = await query;
  return (data ?? []).map((orderRow) => {
    const rawItems = Array.isArray(orderRow.order_items) ? orderRow.order_items : [];
    return {
      id: String(orderRow.id),
      orderCode: String(orderRow.order_code),
      orderType: orderRow.order_type as OrderType,
      tableNumber: orderRow.table_number ? String(orderRow.table_number) : null,
      memberId: orderRow.member_id ? String(orderRow.member_id) : null,
      customerName: String(orderRow.customer_name),
      customerPhone: orderRow.customer_phone ? String(orderRow.customer_phone) : null,
      paymentMethod: orderRow.payment_method as PaymentMethod,
      status: orderRow.status as OrderStatus,
      totalIdr: Number(orderRow.total_idr),
      pointsAwarded: Boolean(orderRow.points_awarded),
      notes: String(orderRow.notes ?? ''),
      createdAt: String(orderRow.created_at),
      items: rawItems.map((row: Record<string, unknown>) => ({
        id: String(row.id),
        orderId: String(row.order_id),
        menuId: row.menu_id ? String(row.menu_id) : null,
        menuNameSnapshot: String(row.menu_name_snapshot),
        variantLabel: String(row.variant_label ?? ''),
        unitPriceIdr: Number(row.unit_price_idr),
        qty: Number(row.qty),
        subtotalIdr: Number(row.subtotal_idr),
      })),
    };
  });
}

export async function updateOrderStatus(params: {
  orderId: string;
  status: OrderStatus;
  awardPoints: boolean;
  staff: StaffUser;
}): Promise<{ order: Order; earnedPoints?: number }> {
  // Kitchen staff (HP Ibu) can only cook and deliver; payment & point awards are Admin-only.
  if (
    params.staff.role === 'dapur' &&
    (params.status === 'lunas' || params.status === 'dibatalkan' || params.awardPoints)
  ) {
    throw new StoreError(
      'Akun Dapur hanya dapat mengubah status Dimasak dan Siap Antar. Pelunasan & poin khusus Admin.',
      403
    );
  }

  const db = getAdminSupabaseClient();

  if (!db) {
    const state = readLocalState();
    const order = state.orders.find((o) => o.id === params.orderId);
    if (!order) throw new StoreError('Pesanan tidak ditemukan.', 404);

    order.status = params.status;
    writeLocalState(state);

    let earnedPoints: number | undefined;
    if (
      params.status === 'lunas' &&
      params.awardPoints &&
      order.memberId &&
      !order.pointsAwarded
    ) {
      const res = await earnPointsForMember({
        memberId: order.memberId,
        amountIdr: order.totalIdr,
        paymentMethod: order.paymentMethod,
        staffId: params.staff.id,
        orderId: order.id,
        note: `Pesanan ${order.orderCode}${order.tableNumber ? ` (${formatTableLabel(order.tableNumber)})` : ' (Bungkus)'}`,
      });
      earnedPoints = res.earnedPoints;
      order.pointsAwarded = true;
    }

    const updated = readLocalState().orders.find((o) => o.id === params.orderId) ?? order;
    return { order: updated, earnedPoints };
  }

  const { data: existingOrder } = await db
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', params.orderId)
    .maybeSingle();

  if (!existingOrder) throw new StoreError('Pesanan tidak ditemukan.', 404);

  const { error: updateErr } = await db
    .from('orders')
    .update({ status: params.status })
    .eq('id', params.orderId);

  if (updateErr) throw new StoreError('Gagal memperbarui status pesanan.', 500);

  let earnedPoints: number | undefined;
  if (
    params.status === 'lunas' &&
    params.awardPoints &&
    existingOrder.member_id &&
    !existingOrder.points_awarded
  ) {
    const res = await earnPointsForMember({
      memberId: String(existingOrder.member_id),
      amountIdr: Number(existingOrder.total_idr),
      paymentMethod: existingOrder.payment_method as PaymentMethod,
      staffId: params.staff.id,
      orderId: params.orderId,
      note: `Pesanan ${existingOrder.order_code}`,
    });
    earnedPoints = res.earnedPoints;
  }

  const refreshed = await getOrderByCode(String(existingOrder.order_code));
  if (!refreshed) throw new StoreError('Pesanan tidak ditemukan.', 404);
  return { order: refreshed, earnedPoints };
}

export async function upsertMenu(input: {
  id?: string;
  name: string;
  category: MenuCategory;
  description: string;
  priceIdr: number;
  badge?: string | null;
  imageUrl?: string | null;
  isAvailable: boolean;
  isFeatured: boolean;
}): Promise<MenuItem> {
  const slug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const db = getAdminSupabaseClient();

  if (!db) {
    const state = readLocalState();
    if (input.id) {
      const idx = state.menus.findIndex((m) => m.id === input.id);
      if (idx === -1) throw new StoreError('Menu tidak ditemukan.', 404);
      state.menus[idx] = {
        ...state.menus[idx],
        name: input.name,
        category: input.category,
        description: input.description,
        priceIdr: input.priceIdr,
        badge: input.badge || null,
        imageUrl: input.imageUrl ?? state.menus[idx].imageUrl,
        isAvailable: input.isAvailable,
        isFeatured: input.isFeatured,
      };
      writeLocalState(state);
      return state.menus[idx];
    }

    const created: MenuItem = {
      id: crypto.randomUUID(),
      slug: `${slug}-${randomDigits(3)}`,
      name: input.name,
      category: input.category,
      description: input.description,
      priceIdr: input.priceIdr,
      variants: [],
      imageUrl: input.imageUrl || null,
      localImageFile: `${slug}.jpg`,
      badge: input.badge || null,
      isAvailable: input.isAvailable,
      isFeatured: input.isFeatured,
      sortOrder: (state.menus.length + 1) * 10,
    };
    state.menus.push(created);
    writeLocalState(state);
    return created;
  }

  const existingFiles = getExistingLocalMenuImages();
  if (input.id) {
    const { data, error } = await db
      .from('menus')
      .update({
        name: input.name,
        category: input.category,
        description: input.description,
        price_idr: input.priceIdr,
        badge: input.badge || null,
        image_url: input.imageUrl,
        is_available: input.isAvailable,
        is_featured: input.isFeatured,
      })
      .eq('id', input.id)
      .select('*')
      .single();

    if (error || !data) throw new StoreError('Gagal memperbarui menu.', 400);
    invalidateCatalogCache();
    return mapDbMenu(data as Record<string, unknown>, existingFiles);
  }

  const { data, error } = await db
    .from('menus')
    .insert({
      slug: `${slug}-${randomDigits(3)}`,
      name: input.name,
      category: input.category,
      description: input.description,
      price_idr: input.priceIdr,
      badge: input.badge || null,
      image_url: input.imageUrl || null,
      is_available: input.isAvailable,
      is_featured: input.isFeatured,
      sort_order: 250,
    })
    .select('*')
    .single();

  if (error || !data) throw new StoreError('Gagal menambah menu baru.', 400);
  invalidateCatalogCache();
  return mapDbMenu(data as Record<string, unknown>, existingFiles);
}

export async function deleteMenu(id: string): Promise<void> {
  const db = getAdminSupabaseClient();
  if (!db) {
    const state = readLocalState();
    const before = state.menus.length;
    state.menus = state.menus.filter((m) => m.id !== id);
    if (state.menus.length === before) throw new StoreError('Menu tidak ditemukan.', 404);
    writeLocalState(state);
    return;
  }

  const { error } = await db.from('menus').delete().eq('id', id);
  if (error) throw new StoreError('Gagal menghapus menu.', 400);
  invalidateCatalogCache();
}

export async function updateSettingsAndRewards(input: {
  pointUnitIdr?: number;
  qrisBonusEnabled?: boolean;
  qrisBonusPoints?: number;
  qrisBonusMinIdr?: number;
  qrisImageUrl?: string | null;
  whatsappNumber?: string | null;
  totalTables?: number;
  rewardAction?: {
    type: 'create' | 'update' | 'delete';
    id?: string;
    title?: string;
    description?: string;
    pointsCost?: number;
    approxValueIdr?: number;
    isActive?: boolean;
  };
}): Promise<{ settings: StoreSettings; rewards: RewardItem[] }> {
  const db = getAdminSupabaseClient();

  if (!db) {
    const state = readLocalState();
    if (input.pointUnitIdr !== undefined) state.settings.pointUnitIdr = input.pointUnitIdr;
    if (input.qrisBonusEnabled !== undefined)
      state.settings.qrisBonusEnabled = input.qrisBonusEnabled;
    if (input.qrisBonusPoints !== undefined) state.settings.qrisBonusPoints = input.qrisBonusPoints;
    if (input.qrisBonusMinIdr !== undefined) state.settings.qrisBonusMinIdr = input.qrisBonusMinIdr;
    if (input.qrisImageUrl !== undefined) state.settings.qrisImageUrl = input.qrisImageUrl;
    if (input.whatsappNumber !== undefined) state.settings.whatsappNumber = input.whatsappNumber;
    if (input.totalTables !== undefined) state.settings.totalTables = input.totalTables;

    if (input.rewardAction) {
      const ra = input.rewardAction;
      if (ra.type === 'create' && ra.title && ra.pointsCost) {
        state.rewards.push({
          id: crypto.randomUUID(),
          slug: `hadiah-${randomDigits(4)}`,
          title: ra.title,
          description: ra.description ?? '',
          pointsCost: ra.pointsCost,
          approxValueIdr: ra.approxValueIdr ?? 0,
          imageUrl: null,
          isActive: ra.isActive ?? true,
          sortOrder: (state.rewards.length + 1) * 10,
        });
      } else if (ra.type === 'update' && ra.id) {
        const target = state.rewards.find((r) => r.id === ra.id);
        if (target) {
          if (ra.title !== undefined) target.title = ra.title;
          if (ra.description !== undefined) target.description = ra.description;
          if (ra.pointsCost !== undefined) target.pointsCost = ra.pointsCost;
          if (ra.approxValueIdr !== undefined) target.approxValueIdr = ra.approxValueIdr;
          if (ra.isActive !== undefined) target.isActive = ra.isActive;
        }
      } else if (ra.type === 'delete' && ra.id) {
        state.rewards = state.rewards.filter((r) => r.id !== ra.id);
      }
    }

    writeLocalState(state);
    return { settings: state.settings, rewards: await getRewards(true) };
  }

  const patch: Record<string, unknown> = {};
  if (input.pointUnitIdr !== undefined) patch.point_unit_idr = input.pointUnitIdr;
  if (input.qrisBonusEnabled !== undefined) patch.qris_bonus_enabled = input.qrisBonusEnabled;
  if (input.qrisBonusPoints !== undefined) patch.qris_bonus_points = input.qrisBonusPoints;
  if (input.qrisBonusMinIdr !== undefined) patch.qris_bonus_min_idr = input.qrisBonusMinIdr;
  if (input.qrisImageUrl !== undefined) patch.qris_image_url = input.qrisImageUrl;
  if (input.whatsappNumber !== undefined) patch.whatsapp_number = input.whatsappNumber;
  if (input.totalTables !== undefined) patch.total_tables = input.totalTables;

  if (Object.keys(patch).length > 0) {
    const { error } = await db.from('store_settings').update(patch).eq('id', 1);
    if (error) throw new StoreError('Gagal menyimpan pengaturan poin.', 400);
  }

  if (input.rewardAction) {
    const ra = input.rewardAction;
    if (ra.type === 'create' && ra.title && ra.pointsCost) {
      await db.from('rewards').insert({
        slug: `hadiah-${randomDigits(4)}`,
        title: ra.title,
        description: ra.description ?? '',
        points_cost: ra.pointsCost,
        approx_value_idr: ra.approxValueIdr ?? 0,
        is_active: ra.isActive ?? true,
        sort_order: 200,
      });
    } else if (ra.type === 'update' && ra.id) {
      const rwPatch: Record<string, unknown> = {};
      if (ra.title !== undefined) rwPatch.title = ra.title;
      if (ra.description !== undefined) rwPatch.description = ra.description;
      if (ra.pointsCost !== undefined) rwPatch.points_cost = ra.pointsCost;
      if (ra.approxValueIdr !== undefined) rwPatch.approx_value_idr = ra.approxValueIdr;
      if (ra.isActive !== undefined) rwPatch.is_active = ra.isActive;
      await db.from('rewards').update(rwPatch).eq('id', ra.id);
    } else if (ra.type === 'delete' && ra.id) {
      await db.from('rewards').delete().eq('id', ra.id);
    }
  }

  invalidateCatalogCache();
  return {
    settings: await getStoreSettings(),
    rewards: await getRewards(true),
  };
}

export function isUsingLocalPreviewStore(): boolean {
  return !isSupabaseAdminConfigured();
}
