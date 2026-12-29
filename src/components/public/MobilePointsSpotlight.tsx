import Link from 'next/link';
import { Award, Gift, QrCode } from 'lucide-react';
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
      <section aria-label="Ringkasan poin member" className="mx-auto max-w-7xl px-4 pb-3 sm:px-6 lg:hidden">
        <div className="rounded-2xl bg-charcoal p-4 text-bg">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-gold">
                Saldo Poin {member.fullName}
              </p>
              <p className="tabular-nums mt-0.5 font-display text-2xl font-extrabold text-white">
                {member.pointsBalance} Poin
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/member"
                aria-label="Buka QR Member saya"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/25 bg-white/10 text-white hover:bg-white/15"
              >
                <QrCode className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </Link>
              <Link
                href="/member/tukar"
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-bold text-white hover:bg-accent-hover"
              >
                <Gift className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Tukar Poin</span>
              </Link>
            </div>
          </div>

          {progress.targetReward ? (
            <div className="mt-3">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#DFD5C9]">
                <span>
                  {progress.redeemableCount > 0
                    ? `${progress.redeemableCount} hadiah siap ditukar`
                    : `Kurang ${progress.pointsNeeded} poin lagi`}
                </span>
                <span className="truncate font-semibold text-gold">
                  {progress.targetReward.title}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gold transition-all"
                  style={{ width: `${progress.progressPercent}%` }}
                />
              </div>
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Info program poin member" className="mx-auto max-w-7xl px-4 pb-3 sm:px-6 lg:hidden">
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-charcoal p-4 text-bg">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-gold">
            <Award className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Poin Mas Koko</span>
          </p>
          <p className="tabular-nums mt-1 font-display text-base font-bold leading-snug text-white">
            {formatRupiah(settings.pointUnitIdr)} = 1 Poin · Gratis Paket Lele
          </p>
          <p className="mt-0.5 text-xs text-[#DFD5C9]">
            Daftar 10 detik cukup No. HP &amp; Nama.
          </p>
        </div>
        <Link
          href="/member/masuk"
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-accent px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-accent-hover"
        >
          Daftar Poin
        </Link>
      </div>
    </section>
  );
}
