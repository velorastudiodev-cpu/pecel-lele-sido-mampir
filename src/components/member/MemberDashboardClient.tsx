'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { Coins, Gift, RefreshCw, Ticket } from 'lucide-react';
import { toast } from 'sonner';
import { WARM_EASE } from '@/components/ui/MotionPrimitives';
import { formatPhoneDisplay, formatRupiah, formatWIB } from '@/lib/format';
import { getNextRewardProgress } from '@/lib/points';
import type { Member, PointLedgerEntry, RedemptionClaim, RewardItem } from '@/lib/types';
import { cn } from '@/lib/utils';

interface MemberDashboardClientProps {
  initialMember: Member;
  initialLedger: PointLedgerEntry[];
  initialActiveClaim: RedemptionClaim | null;
  rewards: RewardItem[];
}

export function MemberDashboardClient({
  initialMember,
  initialLedger,
  initialActiveClaim,
  rewards,
}: MemberDashboardClientProps) {
  const [member, setMember] = useState(initialMember);
  const [ledger, setLedger] = useState(initialLedger);
  const [activeClaim, setActiveClaim] = useState(initialActiveClaim);
  const [refreshing, setRefreshing] = useState(false);
  const [showAllLedger, setShowAllLedger] = useState(false);

  const progress = getNextRewardProgress(member.pointsBalance, rewards);
  const displayedLedger = showAllLedger ? ledger : ledger.slice(0, 6);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const res = await fetch('/api/member/me', { cache: 'no-store' });
      if (!res.ok) throw new Error('Gagal memuat ulang saldo.');
      const data = (await res.json()) as {
        member: Member;
        ledger: PointLedgerEntry[];
        activeClaim: RedemptionClaim | null;
      };
      setMember(data.member);
      setLedger(data.ledger);
      setActiveClaim(data.activeClaim);
      toast.success('Saldo dan riwayat poin diperbarui.');
    } catch {
      toast.error('Gagal memuat ulang saldo. Periksa koneksi internet.');
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <main
      id="konten-utama"
      className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10"
    >
      {activeClaim ? (
        <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-2xl border-2 border-accent bg-surface p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
              <Ticket className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-accent">
                Voucher Klaim Aktif · {activeClaim.claimCode}
              </p>
              <p className="font-display text-base font-bold text-ink">
                {activeClaim.rewardTitle} ({activeClaim.pointsCostSnapshot} Poin)
              </p>
            </div>
          </div>
          <Link
            href="/member/tukar"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover sm:w-auto"
          >
            Buka Barcode Voucher
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Mobile-first priority: Saldo & Progres sits first on Android, right-top on desktop */}
        <div className="order-1 space-y-6 lg:order-2 lg:col-span-7">
          <section
            aria-label="Saldo dan progres poin"
            className="rounded-3xl border border-border bg-surface p-6"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h1 className="font-display text-lg font-bold text-ink">
                  Saldo &amp; Progres Hadiah
                </h1>
                <p className="mt-2 text-sm text-ink-muted">Saldo Poin Aktif</p>
                <div className="mt-1 flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-tint text-gold-ink">
                    <Coins className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="tabular-nums font-display text-4xl font-extrabold tracking-tight text-ink">
                    {member.pointsBalance} Poin
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleRefresh()}
                  disabled={refreshing}
                  aria-label="Muat ulang saldo poin"
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-bg px-3.5 py-2 text-sm font-semibold text-ink hover:bg-surface-warm disabled:opacity-60"
                >
                  <RefreshCw
                    className={cn('h-4 w-4', refreshing && 'animate-spin')}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="sm:hidden">Perbarui</span>
                </button>
                <Link
                  href="/member/tukar"
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover sm:flex-initial"
                >
                  <Gift className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Tukar Poin Sekarang</span>
                </Link>
              </div>
            </div>

            {progress.targetReward ? (
              <div className="mt-5">
                <div
                  className="h-2.5 w-full overflow-hidden rounded-full bg-surface-warm"
                  role="progressbar"
                  aria-valuenow={progress.progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progres menuju menu hadiah berikutnya"
                >
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress.progressPercent}%` }}
                    transition={{ duration: 0.7, ease: WARM_EASE }}
                    className="h-full rounded-full bg-gold"
                  />
                </div>

                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-ink-muted">
                    {progress.pointsNeeded > 0 ? (
                      <>
                        <strong className="tabular-nums font-semibold text-ink">
                          {progress.pointsNeeded} poin lagi
                        </strong>{' '}
                        untuk{' '}
                        <strong className="font-semibold text-ink">
                          {progress.targetReward.title}
                        </strong>{' '}
                        ({progress.targetReward.pointsCost} Poin)
                      </>
                    ) : (
                      <>
                        Saldo cukup untuk{' '}
                        <strong className="font-semibold text-ink">
                          {progress.targetReward.title}
                        </strong>
                      </>
                    )}
                  </p>
                  {progress.redeemableCount > 0 ? (
                    <span className="inline-flex w-fit rounded-full bg-success-tint px-3 py-1 text-xs font-bold text-success">
                      Sudah bisa tukar {progress.redeemableCount} menu hadiah
                    </span>
                  ) : null}
                </div>
              </div>
            ) : null}
          </section>

          <section
            id="riwayat"
            aria-label="Riwayat poin terakhir"
            className="scroll-mt-24 rounded-3xl border border-border bg-surface p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-ink">Riwayat Poin Terakhir</h2>
              {ledger.length > 6 ? (
                <button
                  type="button"
                  onClick={() => setShowAllLedger((prev) => !prev)}
                  className="min-h-11 px-2 text-sm font-semibold text-accent hover:text-accent-hover"
                >
                  {showAllLedger ? 'Tampilkan Ringkas' : `Lihat Semua (${ledger.length})`}
                </button>
              ) : null}
            </div>

            {ledger.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-border bg-bg p-6 text-center">
                <p className="font-display text-base font-bold text-ink">
                  Belum ada riwayat poin
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  Tunjukkan QR Member di samping ini ke kasir Mas Koko saat belanja pertama kali
                  untuk langsung mengumpulkan poin.
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {displayedLedger.map((entry) => {
                  const isEarn = entry.deltaPoints > 0;
                  const badge =
                    entry.entryType === 'earn_qris'
                      ? { label: 'QRIS Warung', cls: 'bg-success-tint text-success' }
                      : entry.entryType === 'earn_tunai'
                        ? { label: 'Tunai', cls: 'bg-surface-warm text-ink' }
                        : { label: 'Tukar Tatap Muka', cls: 'bg-gold-tint text-gold-ink' };

                  return (
                    <li
                      key={entry.id}
                      className="flex flex-col gap-2 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">
                          {entry.note || 'Transaksi Warung'}
                          {entry.purchaseAmountIdr > 0
                            ? ` (${formatRupiah(entry.purchaseAmountIdr)})`
                            : ''}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {formatWIB(entry.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-1 text-xs font-semibold',
                            badge.cls
                          )}
                        >
                          {badge.label}
                        </span>
                        <span
                          className={cn(
                            'tabular-nums min-w-[74px] text-right font-display text-base font-bold',
                            isEarn ? 'text-success' : 'text-accent'
                          )}
                        >
                          {isEarn ? `+${entry.deltaPoints}` : entry.deltaPoints} Poin
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Digital Member QR Card: left on desktop, right below Saldo on Android */}
        <div className="order-2 lg:order-1 lg:col-span-5">
          <section
            aria-label="Kartu member digital"
            className="rounded-3xl bg-charcoal p-6 text-bg sm:p-7"
          >
            <div className="border-b border-white/15 pb-3.5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#E6DDD2]">
                Kartu Member Digital
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-[0.1em] text-gold">
                Member Sido Mampir
              </span>
              <span className="font-mono text-xs font-bold text-gold">
                ID: {member.memberCode}
              </span>
            </div>

            <p className="mt-2 font-display text-2xl font-extrabold text-white">
              {member.fullName}
            </p>
            <p className="tabular-nums mt-0.5 text-sm text-[#D8CEC2]">
              {formatPhoneDisplay(member.phone)}
            </p>

            <div className="mt-6 flex flex-col items-center rounded-2xl bg-white p-5">
              <QRCodeSVG
                value={member.memberCode}
                size={196}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#1F1814"
                aria-label={`Kode QR Member ${member.memberCode}`}
              />
              <p className="mt-3 font-mono text-sm font-bold tracking-wider text-charcoal">
                {member.memberCode}
              </p>
            </div>

            <p className="mt-5 text-center text-sm leading-relaxed text-[#DFD5C9]">
              Tunjukkan QR ini ke kasir saat bayar QRIS atau tunai untuk langsung dapat poin.
            </p>
          </section>

          <p className="mt-3 text-center text-xs text-ink-muted">
            Login cepat pakai Nomor HP &amp; Nama, bisa dipasang ke layar utama HP.
          </p>
        </div>
      </div>
    </main>
  );
}
