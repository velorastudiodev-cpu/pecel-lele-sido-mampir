'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  Camera,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Search,
  TicketCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { QrScannerModal } from '@/components/admin/QrScannerModal';
import { SPRING_SNAPPY } from '@/components/ui/MotionPrimitives';
import { formatPhoneDisplay, formatRupiah } from '@/lib/format';
import { calculateEarnedPoints } from '@/lib/points';
import type { Member, PaymentMethod, RedemptionClaim, StoreSettings } from '@/lib/types';
import { cn } from '@/lib/utils';

interface KasirPanelClientProps {
  initialClaims: RedemptionClaim[];
  initialMembers: Member[];
  settings: StoreSettings;
  todayStats: {
    ordersCount: number;
    pendingClaimsCount: number;
  };
}

const PRESET_AMOUNTS = [20000, 23000, 33000, 50000];

export function KasirPanelClient({
  initialClaims,
  initialMembers,
  settings,
  todayStats,
}: KasirPanelClientProps) {
  const [scannerOpen, setScannerOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'earn' | 'redeem'>('earn');

  const [memberQuery, setMemberQuery] = useState('');
  const [memberResults, setMemberResults] = useState<Member[]>(initialMembers);
  const [searchingMember, setSearchingMember] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(initialMembers[0] ?? null);
  const [amountInput, setAmountInput] = useState('20000');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qris');
  const [earnNote, setEarnNote] = useState('');
  const [submittingEarn, setSubmittingEarn] = useState(false);
  const memberInputRef = useRef<HTMLInputElement | null>(null);

  const [claims, setClaims] = useState<RedemptionClaim[]>(initialClaims);
  const [claimCodeInput, setClaimCodeInput] = useState('');
  const [lookingUpClaim, setLookingUpClaim] = useState(false);
  const [decidingCode, setDecidingCode] = useState<string | null>(null);
  const [sessionPointsGiven, setSessionPointsGiven] = useState(0);
  const [sessionRedeemed, setSessionRedeemed] = useState(0);

  const amountIdr = useMemo(() => {
    const digits = amountInput.replace(/\D/g, '');
    return digits ? Number(digits) : 0;
  }, [amountInput]);

  const pointsPreview = useMemo(
    () => calculateEarnedPoints(amountIdr, paymentMethod, settings),
    [amountIdr, paymentMethod, settings]
  );

  const fetchPendingClaims = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/claims/verify', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { claims?: RedemptionClaim[] };
      if (data.claims) setClaims(data.claims);
    } catch {
      // Ignore background refresh error
    }
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      void fetchPendingClaims();
    }, 6000);
    return () => window.clearInterval(id);
  }, [fetchPendingClaims]);

  async function searchMemberNow(q: string, autoSelectFirst = false) {
    setSearchingMember(true);
    try {
      const res = await fetch(`/api/admin/members?q=${encodeURIComponent(q)}`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as { members?: Member[] };
      const list = data.members ?? [];
      setMemberResults(list);
      if (autoSelectFirst && list.length > 0) {
        setSelectedMember(list[0]);
        setMobileTab('earn');
        toast.success(`Member ditemukan: ${list[0].fullName} (${list[0].pointsBalance} Poin)`);
      } else if (autoSelectFirst && list.length === 0) {
        toast.error(`Member dengan kode/nomor "${q}" belum terdaftar.`);
      }
    } finally {
      setSearchingMember(false);
    }
  }

  async function handleLookupClaim(codeToCheck: string) {
    const clean = codeToCheck.trim().toUpperCase();
    if (!clean) return;
    setLookingUpClaim(true);
    try {
      const res = await fetch(`/api/admin/claims/verify?code=${encodeURIComponent(clean)}`, {
        cache: 'no-store',
      });
      const data = (await res.json()) as { claim?: RedemptionClaim; error?: string };
      if (!res.ok || !data.claim) {
        toast.error(data.error ?? 'Kode klaim tidak valid.');
        return;
      }
      const found = data.claim;
      setClaims((prev) => {
        const without = prev.filter((c) => c.id !== found.id);
        return [found, ...without];
      });
      setClaimCodeInput('');
      setMobileTab('redeem');
      toast.success(`Tiket ${found.claimCode} (${found.rewardTitle}) ditemukan.`);
    } catch {
      toast.error('Gagal memeriksa kode klaim.');
    } finally {
      setLookingUpClaim(false);
    }
  }

  function handleQrDecoded(raw: string) {
    const upper = raw.trim().toUpperCase();
    if (upper.startsWith('MK-')) {
      setClaimCodeInput(upper);
      void handleLookupClaim(upper);
      return;
    }
    setMemberQuery(raw.trim());
    void searchMemberNow(raw.trim(), true);
  }

  async function handleEarnSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedMember) {
      toast.error('Scan QR Member atau cari Nomor HP pelanggan dulu.');
      memberInputRef.current?.focus();
      return;
    }
    if (pointsPreview.totalPoints <= 0) {
      toast.error(`Nominal minimal ${formatRupiah(settings.pointUnitIdr)} untuk 1 poin.`);
      return;
    }

    setSubmittingEarn(true);
    try {
      const res = await fetch('/api/admin/points/earn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: selectedMember.id,
          amountIdr,
          paymentMethod,
          note: earnNote.trim(),
        }),
      });
      const data = (await res.json()) as {
        earnedPoints?: number;
        newBalance?: number;
        error?: string;
      };
      if (!res.ok || data.earnedPoints === undefined || data.newBalance === undefined) {
        toast.error(data.error ?? 'Gagal mencatat poin.');
        return;
      }

      const updated: Member = { ...selectedMember, pointsBalance: data.newBalance };
      setSelectedMember(updated);
      setMemberResults((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setSessionPointsGiven((n) => n + data.earnedPoints!);
      setEarnNote('');
      toast.success(
        `+${data.earnedPoints} Poin dicatat untuk ${updated.fullName}. Saldo kini ${data.newBalance} Poin.`
      );
    } catch {
      toast.error('Koneksi gagal saat mencatat poin.');
    } finally {
      setSubmittingEarn(false);
    }
  }

  async function handleClaimDecision(claim: RedemptionClaim, decision: 'approve' | 'reject') {
    setDecidingCode(claim.claimCode);
    try {
      const res = await fetch('/api/admin/claims/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ claimCode: claim.claimCode, decision }),
      });
      const data = (await res.json()) as {
        status?: string;
        remainingPoints?: number;
        deductedPoints?: number;
        error?: string;
      };
      if (!res.ok) {
        toast.error(data.error ?? 'Gagal memproses klaim.');
        void fetchPendingClaims();
        return;
      }

      setClaims((prev) => prev.filter((c) => c.claimCode !== claim.claimCode));
      if (decision === 'approve') {
        setSessionRedeemed((n) => n + 1);
        if (selectedMember && selectedMember.id === claim.memberId && data.remainingPoints !== undefined) {
          setSelectedMember({ ...selectedMember, pointsBalance: data.remainingPoints });
        }
        toast.success(
          `Valid! -${data.deductedPoints} Poin dipotong. Silakan sampaikan "${claim.rewardTitle}" ke dapur Ibu/Ayah.`
        );
      } else {
        toast.success(`Klaim ${claim.claimCode} ditolak. Poin member tetap utuh.`);
      }
    } catch {
      toast.error('Gagal memproses konfirmasi klaim.');
    } finally {
      setDecidingCode(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-extrabold text-ink sm:text-[28px]">
            Kasir Poin &amp; Penukaran
          </h1>
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-charcoal px-4 py-2 text-xs font-bold text-white hover:opacity-90 xl:hidden"
          >
            <Camera className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Scan QR</span>
          </button>
        </div>

        <div className="tabular-nums flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-ink-muted sm:text-sm">
          <span>
            Pesanan: <strong className="text-ink">{todayStats.ordersCount}</strong>
          </span>
          <span>·</span>
          <span>
            Poin Sesi: <strong className="text-success">+{sessionPointsGiven}</strong>
          </span>
          <span>·</span>
          <span>
            Ditukar: <strong className="text-accent">{sessionRedeemed}</strong>
          </span>
        </div>
      </div>

      {/* Big thumb-friendly 2-tab segmented switcher on mobile/tablet (< xl) */}
      <div
        role="tablist"
        aria-label="Mode kerja kasir"
        className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-border bg-surface-warm p-1.5 xl:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'earn'}
          onClick={() => setMobileTab('earn')}
          className={cn(
            'relative min-h-12 rounded-xl px-3 text-sm font-bold transition-colors',
            mobileTab === 'earn' ? 'text-ink' : 'text-ink-muted hover:text-ink'
          )}
        >
          {mobileTab === 'earn' ? (
            <motion.span
              layoutId="kasir-mobile-tab-pill"
              transition={SPRING_SNAPPY}
              aria-hidden="true"
              className="absolute inset-0 rounded-xl bg-surface shadow-xs"
            />
          ) : null}
          <span className="relative z-10">Tambah Poin</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'redeem'}
          onClick={() => setMobileTab('redeem')}
          className={cn(
            'relative flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition-colors',
            mobileTab === 'redeem' ? 'text-ink' : 'text-ink-muted hover:text-ink'
          )}
        >
          {mobileTab === 'redeem' ? (
            <motion.span
              layoutId="kasir-mobile-tab-pill"
              transition={SPRING_SNAPPY}
              aria-hidden="true"
              className="absolute inset-0 rounded-xl bg-surface shadow-xs"
            />
          ) : null}
          <span className="relative z-10">Antrean Tukar</span>
          {claims.length > 0 ? (
            <span className="relative z-10 tabular-nums rounded-full bg-accent px-2 py-0.5 text-xs font-extrabold text-white">
              {claims.length}
            </span>
          ) : null}
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Column 1: Tambah Poin Belanja */}
        <section
          aria-label="Tambah poin belanja"
          className={cn(
            'rounded-3xl border border-border bg-surface p-5 sm:p-6 xl:col-span-6',
            mobileTab === 'earn' ? 'block' : 'hidden xl:block'
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-ink">1. Tambah Poin Belanja</h2>
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="hidden min-h-11 items-center gap-2 rounded-xl bg-charcoal px-4 py-2 text-xs font-semibold text-white hover:opacity-90 xl:inline-flex sm:text-sm"
            >
              <Camera className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Buka Kamera Scan QR</span>
            </button>
          </div>

          <div className="mt-4">
            <label htmlFor="kasir-cari-member" className="sr-only">
              Cari Nomor HP, Nama, atau Kode Member
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  ref={memberInputRef}
                  id="kasir-cari-member"
                  type="text"
                  value={memberQuery}
                  onChange={(e) => {
                    setMemberQuery(e.target.value);
                    void searchMemberNow(e.target.value);
                  }}
                  placeholder="Cari No. HP, Nama, atau ID..."
                  className="min-h-11 w-full rounded-xl border border-border bg-bg py-2 pl-10 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
                />
              </div>
              <button
                type="button"
                onClick={() => void searchMemberNow(memberQuery, true)}
                disabled={searchingMember}
                className="min-h-11 rounded-xl border border-border bg-bg px-4 text-sm font-semibold text-ink hover:bg-surface-warm"
              >
                {searchingMember ? '...' : 'Cari'}
              </button>
            </div>
          </div>

          {selectedMember ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface-warm/70 p-4">
              <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-success" />
                <div>
                  <p className="font-display text-base font-bold text-ink">
                    {selectedMember.fullName}
                  </p>
                  <p className="tabular-nums text-xs text-ink-muted">
                    {formatPhoneDisplay(selectedMember.phone)} · {selectedMember.memberCode}
                  </p>
                </div>
              </div>
              <span className="tabular-nums rounded-full border border-gold/40 bg-gold-tint px-3 py-1 text-xs font-bold text-gold-ink">
                Saldo: {selectedMember.pointsBalance} Poin
              </span>
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-border bg-bg p-4 text-xs text-ink-muted">
              Belum ada member dipilih. Scan QR pelanggan atau cari Nomor HP / Nama di atas.
            </div>
          )}

          {memberResults.length > 1 ? (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {memberResults.slice(0, 5).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMember(m)}
                  className={cn(
                    'min-h-9 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
                    selectedMember?.id === m.id
                      ? 'border-accent bg-accent/10 text-accent'
                      : 'border-border bg-bg text-ink-muted hover:text-ink'
                  )}
                >
                  {m.fullName} ({m.pointsBalance}p)
                </button>
              ))}
            </div>
          ) : null}

          <form onSubmit={(e) => void handleEarnSubmit(e)} className="mt-5 space-y-4">
            <div>
              <label htmlFor="kasir-nominal" className="block text-xs font-bold text-ink">
                Total Belanja (Rp)
              </label>
              <input
                id="kasir-nominal"
                type="text"
                inputMode="numeric"
                value={amountIdr > 0 ? amountIdr.toLocaleString('id-ID') : ''}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="20.000"
                className="tabular-nums mt-1.5 min-h-14 w-full rounded-2xl border border-border bg-bg px-4 py-2.5 font-display text-2xl font-extrabold text-ink focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
              />
              <div className="mt-2.5 grid grid-cols-4 gap-2">
                {PRESET_AMOUNTS.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAmountInput(String(val))}
                    className={cn(
                      'tabular-nums min-h-11 rounded-xl border px-1.5 py-2 text-xs font-semibold transition-colors',
                      amountIdr === val
                        ? 'border-accent bg-accent/10 text-accent'
                        : 'border-border bg-surface text-ink hover:bg-surface-warm'
                    )}
                  >
                    {formatRupiah(val)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={paymentMethod === 'qris'}
                onClick={() => setPaymentMethod('qris')}
                className={cn(
                  'flex min-h-12 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors sm:text-sm',
                  paymentMethod === 'qris'
                    ? 'border-2 border-success bg-success-tint text-success'
                    : 'border-border bg-surface text-ink-muted hover:text-ink'
                )}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>
                  QRIS {settings.qrisBonusEnabled ? `(+${settings.qrisBonusPoints})` : ''}
                </span>
              </button>
              <button
                type="button"
                aria-pressed={paymentMethod === 'tunai'}
                onClick={() => setPaymentMethod('tunai')}
                className={cn(
                  'flex min-h-12 items-center justify-center rounded-xl border px-3 py-2 text-xs font-bold transition-colors sm:text-sm',
                  paymentMethod === 'tunai'
                    ? 'border-2 border-charcoal bg-surface-warm text-ink'
                    : 'border-border bg-surface text-ink-muted hover:text-ink'
                )}
              >
                Tunai
              </button>
            </div>

            <div>
              <label htmlFor="kasir-catatan" className="block text-xs font-semibold text-ink-muted">
                Catatan Singkat (opsional)
              </label>
              <input
                id="kasir-catatan"
                type="text"
                value={earnNote}
                onChange={(e) => setEarnNote(e.target.value)}
                placeholder="Contoh: Makan keluarga Meja 04"
                className="mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
              />
            </div>

            <div className="rounded-2xl border border-gold/40 bg-gold-tint p-4 text-sm text-gold-ink">
              <p className="tabular-nums font-bold">
                Poin ditambahkan: +{pointsPreview.totalPoints} Poin
              </p>
              <p className="mt-0.5 text-xs">
                {pointsPreview.basePoints} Poin belanja
                {pointsPreview.bonusPoints > 0
                  ? ` + ${pointsPreview.bonusPoints} Bonus QRIS`
                  : ''}
              </p>
            </div>

            <button
              type="submit"
              disabled={submittingEarn || !selectedMember || pointsPreview.totalPoints <= 0}
              className="flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-success px-5 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {submittingEarn ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Mencatat Poin...</span>
                </>
              ) : (
                <span>Catat &amp; Tambah +{pointsPreview.totalPoints} Poin</span>
              )}
            </button>
          </form>
        </section>

        {/* Column 2: Antrean Tukar Menu di Kasir */}
        <section
          aria-label="Antrean tukar menu tatap muka"
          className={cn(
            'rounded-3xl border border-border bg-surface p-5 sm:p-6 xl:col-span-6',
            mobileTab === 'redeem' ? 'block' : 'hidden xl:block'
          )}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-ink">
              2. Antrean Tukar Menu di Kasir
            </h2>
            <div className="flex items-center gap-2">
              <span className="tabular-nums rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-bold text-accent">
                {claims.length} Aktif
              </span>
              <button
                type="button"
                onClick={() => void fetchPendingClaims()}
                aria-label="Muat ulang antrean tukar poin"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-bg text-ink hover:bg-surface-warm"
              >
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleLookupClaim(claimCodeInput);
            }}
            className="mt-4 flex gap-2"
          >
            <label htmlFor="kasir-kode-klaim" className="sr-only">
              Ketik Kode Klaim
            </label>
            <input
              id="kasir-kode-klaim"
              type="text"
              value={claimCodeInput}
              onChange={(e) => setClaimCodeInput(e.target.value)}
              placeholder="Ketik Kode Klaim (cth: MK-4829)"
              className="min-h-11 flex-1 rounded-xl border border-border bg-bg px-3.5 py-2 font-mono text-sm uppercase text-ink placeholder:font-sans placeholder:normal-case placeholder:text-ink-muted focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
            />
            <button
              type="submit"
              disabled={lookingUpClaim || !claimCodeInput.trim()}
              className="min-h-11 rounded-xl bg-charcoal px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {lookingUpClaim ? '...' : 'Cek'}
            </button>
          </form>

          {claims.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-border bg-bg p-8 text-center">
              <TicketCheck
                className="mx-auto h-8 w-8 text-ink-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <p className="mt-3 font-display text-base font-bold text-ink">
                Belum Ada Antrean Tukar Poin
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Saat pelanggan membuat voucher di HP mereka, tiket otomatis muncul di sini atau scan
                Barcode/QR pelanggan memakai tombol kamera.
              </p>
            </div>
          ) : (
            <ul className="mt-5 space-y-4">
              {claims.map((claim) => {
                const busy = decidingCode === claim.claimCode;
                return (
                  <li
                    key={claim.id}
                    className="rounded-2xl border border-border border-l-4 border-l-gold bg-bg p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-lg font-bold text-ink">{claim.claimCode}</p>
                        <p className="mt-0.5 text-sm font-bold text-ink">
                          {claim.memberName ?? 'Member Sido Mampir'}
                        </p>
                        {claim.memberPhone ? (
                          <p className="tabular-nums text-xs text-ink-muted">
                            {formatPhoneDisplay(claim.memberPhone)}
                            {claim.memberBalance !== undefined
                              ? ` · Saldo ${claim.memberBalance} Poin`
                              : ''}
                          </p>
                        ) : null}
                      </div>
                      <span className="rounded-full border border-gold/40 bg-gold-tint px-3 py-1 text-xs font-bold text-gold-ink">
                        Menunggu
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-1 border-t border-border pt-3">
                      <p className="font-display text-sm font-bold text-accent">
                        {claim.rewardTitle}
                      </p>
                      <p className="tabular-nums text-xs font-bold text-accent">
                        (Potong {claim.pointsCostSnapshot} Poin)
                      </p>
                    </div>

                    <div className="mt-3.5 flex gap-2.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleClaimDecision(claim, 'approve')}
                        className="flex min-h-12 flex-1 items-center justify-center rounded-xl bg-success px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-55 sm:text-sm"
                      >
                        {busy ? 'Memproses...' : 'Serahkan Menu & Potong Poin'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleClaimDecision(claim, 'reject')}
                        className="min-h-12 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-warm disabled:opacity-55 sm:text-sm"
                      >
                        Tolak
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleQrDecoded}
      />
    </div>
  );
}
