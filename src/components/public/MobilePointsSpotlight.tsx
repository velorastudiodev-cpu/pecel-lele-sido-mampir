import Link from 'next/link';
import { Award, Gift, QrCode, ShoppingBag } from 'lucide-react';
import { formatRupiah } from '@/lib/format';
import { getNextRewardProgress } from '@/lib/points';
import type { Member, RewardItem, StoreSettings } from '@/lib/types';

interface MobilePointsSpotlightProps {
  member: Member | null;
  rewards: RewardItem[];
  settings: StoreSettings;
}

export function MobilePointsSpotlight({
  member,
  rewards,
  settings,
}: MobilePointsSpotlightProps) {
  if (member) {
    const progress = getNextRewardProgress(member.pointsBalance, rewards);

    return (
      <section aria-label="Ringkasan poin member" className="mx-auto max-w-7xl px-4 pb-4 sm:px-6 lg:hidden">
        <div className="rounded-2xl bg-charcoal p-5 text-bg">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.1em] text-gold">
                Saldo Poin {member.fullName}
              </p>
              <p className="tabular-nums mt-1 font-display text-3xl font-extrabold text-white">
                {member.pointsBalance} Poin
              </p>
            </div>
            <span className="rounded-full bg-gold/20 px-3 py-1 font-mono text-xs font-bold text-gold">
              {member.memberCode}
            </span>
          </div>

          {progress.targetReward ? (
            <div className="mt-4">
              <div className="flex items-center justify-between gap-2 text-xs text-[#DFD5C9]">
                <span>
                  {progress.redeemableCount > 0
                    ? `${progress.redeemableCount} menu hadiah sudah bisa ditukar`
                    : `Kurang ${progress.pointsNeeded} poin lagi`}
                </span>
                <span className="font-semibold text-gold">{progress.targetReward.title}</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gold transition-all"
                  style={{ width: `${progress.progressPercent}%` }}
                />
              </div>
            </div>
          ) : null}

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link
              href="/member/tukar"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              <Gift className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Tukar Poin</span>
            </Link>
            <Link
              href="/member"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/15"
            >
              <QrCode className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>QR Saya</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Info program poin member" className="mx-auto max-w-7xl px-4 pb-4 sm:px-6 lg:hidden">
      <div className="rounded-2xl bg-charcoal p-5 text-bg">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-gold">
          <Award className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Program Poin Mas Koko</span>
        </div>
        <h2 className="tabular-nums mt-2 font-display text-xl font-bold leading-snug text-white">
          Belanja {formatRupiah(settings.pointUnitIdr)} = 1 Poin · 60 Poin Gratis Paket Lele
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#DFD5C9]">
          Daftar 10 detik cukup pakai Nomor HP &amp; Nama.{' '}
          {settings.qrisBonusEnabled
            ? `Bayar QRIS min. ${formatRupiah(settings.qrisBonusMinIdr)} dapat +${settings.qrisBonusPoints} bonus poin.`
            : 'Berlaku untuk bayar QRIS maupun tunai di kasir.'}
        </p>
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Link
            href="/member/masuk"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            <QrCode className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Daftar Pakai No. HP</span>
          </Link>
          <Link
            href="/pesan"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/15"
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Pesan dari Meja</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
