'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { Clock, Gift, Loader2, RefreshCw, UtensilsCrossed } from 'lucide-react';
import { toast } from 'sonner';
import { SPRING_SHEET, WARM_EASE } from '@/components/ui/MotionPrimitives';
import { formatRupiah } from '@/lib/format';
import type { Member, RedemptionClaim, RewardItem } from '@/lib/types';
import { cn } from '@/lib/utils';

interface MemberRedeemClientProps {
  initialMember: Member;
  initialActiveClaim: RedemptionClaim | null;
  rewards: RewardItem[];
}

const REWARD_PHOTO_MAP: Record<string, string> = {
  'gratis-es-teh-manis': '/images/menu/es-teh.jpg',
  'gratis-tahu-tempe': '/images/menu/tahu-tempe.jpg',
  'gratis-es-jeruk': '/images/menu/es-jeruk.jpg',
  'gratis-nasi': '/images/menu/nasi-uduk.jpg',
  'gratis-kepala-bebek': '/images/menu/kepala-bebek.jpg',
  'gratis-ati-ampela-es-teh': '/images/menu/usus-goreng.jpg',
  'gratis-lauk-pecel-lele': '/images/menu/lele-saja.jpg',
  'gratis-paket-pecel-lele': '/images/menu/paket-pecel-lele.jpg',
  'gratis-paket-pecel-ayam': '/images/menu/paket-pecel-ayam.jpg',
  'gratis-paket-bebek': '/images/menu/paket-bebek.jpg',
};

function formatCountdown(secondsLeft: number): string {
  const safe = Math.max(0, secondsLeft);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function MemberRedeemClient({
  initialMember,
  initialActiveClaim,
  rewards,
}: MemberRedeemClientProps) {
  const [member, setMember] = useState(initialMember);
  const [activeClaim, setActiveClaim] = useState<RedemptionClaim | null>(initialActiveClaim);
  const [creatingRewardId, setCreatingRewardId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    if (!initialActiveClaim) return 0;
    const diff =
      new Date(initialActiveClaim.expiresAt).getTime() -
      new Date(initialActiveClaim.createdAt).getTime();
    return Math.max(0, Math.floor(diff / 1000));
  });

  useEffect(() => {
    if (!activeClaim) return;
    const syncRemaining = () => {
      const diff = new Date(activeClaim.expiresAt).getTime() - new Date().getTime();
      setSecondsLeft(Math.max(0, Math.floor(diff / 1000)));
    };
    const initTimer = window.setTimeout(syncRemaining, 0);
    const interval = window.setInterval(syncRemaining, 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, [activeClaim]);

  const isExpired = Boolean(activeClaim && secondsLeft <= 0);

  async function refreshMemberState(showToast = false) {
    setCheckingStatus(true);
    try {
      const res = await fetch('/api/member/me', { cache: 'no-store' });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as {
        member: Member;
        activeClaim: RedemptionClaim | null;
      };
      const prevClaim = activeClaim;
      setMember(data.member);
      setActiveClaim(data.activeClaim);
      if (showToast) {
        if (prevClaim && !data.activeClaim && data.member.pointsBalance < member.pointsBalance) {
          toast.success('Penukaran berhasil dikonfirmasi Mas Koko! Pesanan hadiah segera dimasak.');
        } else {
          toast.success('Status voucher dan saldo diperbarui.');
        }
      }
    } catch {
      if (showToast) toast.error('Gagal memeriksa status voucher.');
    } finally {
      setCheckingStatus(false);
    }
  }

  async function handleCreateClaim(reward: RewardItem) {
    setCreatingRewardId(reward.id);
    try {
      const res = await fetch('/api/member/claims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rewardId: reward.id }),
      });
      const data = (await res.json()) as { claim?: RedemptionClaim; error?: string };
      if (!res.ok || !data.claim) {
        toast.error(data.error ?? 'Gagal membuat kode klaim.');
        return;
      }
      setActiveClaim(data.claim);
      setSecondsLeft(600);
      toast.success(`Voucher ${data.claim.claimCode} siap ditunjukkan ke Mas Koko!`);
    } catch {
      toast.error('Koneksi bermasalah. Coba lagi sebentar.');
    } finally {
      setCreatingRewardId(null);
    }
  }

  async function handleCancelClaim() {
    if (!activeClaim) return;
    setCancelling(true);
    try {
      const res = await fetch('/api/member/claims', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ claimId: activeClaim.id }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        toast.error(data.error ?? 'Gagal membatalkan voucher.');
        return;
      }
      setActiveClaim(null);
      toast.success('Voucher klaim dibatalkan. Saldo poin tetap utuh.');
    } catch {
      toast.error('Koneksi bermasalah saat membatalkan voucher.');
    } finally {
      setCancelling(false);
    }
  }

  return (
    <main
      id="konten-utama"
      className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10"
    >
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Ticket panel sits first on mobile when a claim is active so customer can show QR straight away */}
        <aside
          aria-label="Voucher klaim tatap muka aktif"
          className={cn(
            'lg:col-span-5',
            activeClaim ? 'order-1 lg:order-2' : 'order-2 lg:order-2'
          )}
        >
          <p className="font-display text-base font-bold text-ink">
            Voucher Klaim Tatap Muka Aktif
          </p>

          <AnimatePresence mode="wait">
            {activeClaim ? (
              <motion.div
                key={activeClaim.id}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={SPRING_SHEET}
                className="mt-3 rounded-3xl border border-border bg-surface p-6"
              >
              <div className="text-center">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold',
                    isExpired
                      ? 'bg-[#FEF2F2] text-error'
                      : 'bg-success-tint text-success'
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'h-2 w-2 rounded-full',
                      isExpired ? 'bg-error' : 'bg-success'
                    )}
                  />
                  {isExpired ? 'Waktu Voucher Habis' : 'Menunggu Validasi Kasir'}
                </span>

                <h2 className="mt-3 font-display text-2xl font-extrabold leading-snug text-ink">
                  {activeClaim.rewardTitle}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Penukaran {activeClaim.pointsCostSnapshot} Poin · Atas nama {member.fullName}
                </p>
              </div>

              <div className="relative my-6 border-t-2 border-dashed border-border">
                <span
                  aria-hidden="true"
                  className="absolute -left-9 -top-3 h-6 w-6 rounded-full border-r border-border bg-bg"
                />
                <span
                  aria-hidden="true"
                  className="absolute -right-9 -top-3 h-6 w-6 rounded-full border-l border-border bg-bg"
                />
              </div>

              <div className="flex flex-col items-center">
                <div className="rounded-2xl border border-border bg-white p-4">
                  <QRCodeSVG
                    value={activeClaim.claimCode}
                    size={176}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#1F1814"
                    aria-label={`Kode QR klaim ${activeClaim.claimCode}`}
                  />
                </div>
                <p className="mt-3 font-mono text-2xl font-bold tracking-wider text-ink">
                  {activeClaim.claimCode}
                </p>

                <div
                  className={cn(
                    'mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold',
                    isExpired
                      ? 'bg-[#FEF2F2] text-error'
                      : 'bg-gold-tint text-gold-ink'
                  )}
                >
                  <Clock className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span className="tabular-nums">
                    {isExpired
                      ? 'Kode kadaluarsa (> 10 menit). Buat klaim baru.'
                      : `Berlaku selama ${formatCountdown(secondsLeft)} lagi`}
                  </span>
                </div>

                <div className="mt-4 w-full rounded-2xl border border-border bg-bg p-4 text-center text-xs leading-relaxed text-ink-muted">
                  Tunjukkan QR atau sebutkan kode{' '}
                  <strong className="font-mono font-bold text-ink">{activeClaim.claimCode}</strong>{' '}
                  langsung ke Mas Koko di kasir. Poin baru dipotong setelah Admin mengonfirmasi.
                </div>

                <div className="mt-4 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => void refreshMemberState(true)}
                    disabled={checkingStatus}
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-charcoal px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
                  >
                    <RefreshCw
                      className={cn('h-4 w-4', checkingStatus && 'animate-spin')}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>Cek Status</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCancelClaim()}
                    disabled={cancelling}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-warm disabled:opacity-60"
                  >
                    {cancelling ? 'Membatalkan...' : 'Batalkan Klaim'}
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty-voucher"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: WARM_EASE }}
              className="mt-3 rounded-3xl border border-dashed border-border bg-surface p-7 text-center"
            >
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-warm text-accent">
                <Gift className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-display text-lg font-bold text-ink">
                Belum Ada Voucher Aktif
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                Pilih salah satu menu hadiah yang poinnya cukup, lalu klik{' '}
                <strong className="text-ink">Tukar</strong> untuk memunculkan Barcode/QR konfirmasi
                kasir. Poin belum terpotong sebelum Mas Koko menyetujui.
              </p>
            </motion.div>
          )}
          </AnimatePresence>
        </aside>

        {/* Left: Reward Catalog */}
        <section
          aria-label="Katalog menu hadiah"
          className={cn(
            'lg:col-span-7',
            activeClaim ? 'order-2 lg:order-1' : 'order-1 lg:order-1'
          )}
        >
          <p className="text-sm font-semibold text-ink-muted">Katalog Menu Hadiah</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold leading-tight text-ink sm:text-[32px]">
            Pilih Menu untuk Ditukar di Kasir
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Saldo kamu saat ini:{' '}
            <strong className="tabular-nums font-bold text-ink">
              {member.pointsBalance} Poin
            </strong>
            . Penukaran dilakukan tatap muka di warung.
          </p>

          {rewards.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-border bg-surface p-6 text-center text-sm text-ink-muted">
              Belum ada menu hadiah aktif saat ini.
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {rewards.map((reward) => {
                const isClaimedNow = activeClaim?.rewardId === reward.id && !isExpired;
                const canAfford = member.pointsBalance >= reward.pointsCost;
                const shortage = Math.max(0, reward.pointsCost - member.pointsBalance);
                const disabled = !canAfford || Boolean(activeClaim && !isExpired) || Boolean(creatingRewardId);

                return (
                  <motion.article
                    key={reward.id}
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.2, ease: WARM_EASE }}
                    className={cn(
                      'flex flex-col justify-between rounded-2xl bg-surface p-4 transition-shadow hover:shadow-[0_4px_14px_rgba(31,24,20,0.06)]',
                      isClaimedNow
                        ? 'border-2 border-accent'
                        : 'border border-border'
                    )}
                  >
                    <div className="flex items-start gap-3.5">
                      {reward.imageUrl || REWARD_PHOTO_MAP[reward.slug] ? (
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-warm">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={reward.imageUrl || REWARD_PHOTO_MAP[reward.slug]}
                            alt={reward.title}
                            width={128}
                            height={128}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : (
                        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-surface-warm text-accent">
                          <UtensilsCrossed className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <span className="tabular-nums inline-flex rounded-full bg-gold-tint px-2.5 py-0.5 text-xs font-bold text-gold-ink">
                          {reward.pointsCost} Poin
                        </span>
                        <h3 className="mt-1.5 font-display text-base font-bold leading-snug text-ink">
                          {reward.title}
                        </h3>
                        <p className="tabular-nums mt-0.5 text-xs text-ink-muted">
                          Senilai {formatRupiah(reward.approxValueIdr)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                      {canAfford ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-success">
                          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-success" />
                          Bisa Ditukar
                        </span>
                      ) : (
                        <span className="tabular-nums rounded-full bg-surface-warm px-2.5 py-1 text-xs font-semibold text-ink-muted">
                          Kurang {shortage} Poin
                        </span>
                      )}

                      {isClaimedNow ? (
                        <span className="rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-white">
                          Voucher Aktif
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => void handleCreateClaim(reward)}
                          className={cn(
                            'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors',
                            canAfford && !(activeClaim && !isExpired)
                              ? 'border border-border bg-bg text-ink hover:border-accent hover:bg-accent hover:text-white'
                              : 'border border-border bg-bg text-ink-muted opacity-65'
                          )}
                        >
                          {creatingRewardId === reward.id ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              <span>Membuat...</span>
                            </>
                          ) : canAfford ? (
                            <span>Tukar</span>
                          ) : (
                            <span>Poin Kurang</span>
                          )}
                        </button>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
