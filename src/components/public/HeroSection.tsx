import Link from 'next/link';
import { formatRupiah, isWarungOpenWIB } from '@/lib/format';
import type { Member, StoreSettings } from '@/lib/types';

interface HeroSectionProps {
  heroImageSrc: string;
  settings: StoreSettings;
  member: Member | null;
}

export function HeroSection({ heroImageSrc, settings, member }: HeroSectionProps) {
  const status = isWarungOpenWIB();

  return (
    <section className="mx-auto max-w-7xl px-4 pb-10 pt-7 sm:px-6 sm:pb-14 sm:pt-10 lg:px-10 lg:pb-20 lg:pt-14">
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                status.isOpen ? 'bg-success' : 'bg-ink-muted'
              }`}
            />
            <span>{status.label}</span>
          </p>

          <h1 className="mt-4 font-display text-[34px] font-extrabold leading-[1.1] tracking-[-0.025em] text-ink sm:text-[46px] lg:text-[56px] lg:leading-[1.06]">
            Lele Juara, Sambal Uleg Dadakan, Luas untuk Keluarga.
          </h1>

          <p className="mt-5 max-w-xl text-[15px] leading-[1.6] text-ink-muted sm:text-base">
            Pecel lele, pecel ayam potong empat, bebek goreng, hingga nasi uduk hangat. Bayar QRIS
            atau tunai, kumpulkan poin, dan tukar langsung jadi menu gratis di kasir.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href="#menu"
              className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover sm:text-[15px]"
            >
              Lihat Menu &amp; Harga
            </a>
            {member ? (
              <Link
                href="/member"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-surface px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-surface-warm sm:text-[15px]"
              >
                Kartu Poin Saya ({member.pointsBalance} Poin)
              </Link>
            ) : (
              <Link
                href="/member/masuk"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-surface px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-surface-warm sm:text-[15px]"
              >
                Daftar Member Poin
              </Link>
            )}
          </div>

          <dl className="mt-9 grid grid-cols-1 gap-4 border-t border-border pt-6 sm:grid-cols-3 sm:gap-0">
            <div className="sm:pr-5">
              <dt className="tabular-nums font-display text-base font-bold text-ink">
                Mulai Rp 15.000
              </dt>
              <dd className="mt-0.5 text-[13px] leading-snug text-ink-muted">
                Sudah termasuk sambal &amp; lalapan
              </dd>
            </div>
            <div className="border-t border-border pt-4 sm:border-l sm:border-t-0 sm:px-5 sm:pt-0">
              <dt className="tabular-nums font-display text-base font-bold text-ink">
                {formatRupiah(settings.pointUnitIdr)} = 1 Poin
              </dt>
              <dd className="mt-0.5 text-[13px] leading-snug text-ink-muted">
                Tukar tatap muka di kasir
              </dd>
            </div>
            <div className="border-t border-border pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
              <dt className="font-display text-base font-bold text-ink">Tempat Luas</dt>
              <dd className="mt-0.5 text-[13px] leading-snug text-ink-muted">
                Nyaman makan bareng keluarga
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl border border-border bg-surface-warm">
            {/* Hero image uses eager fetchPriority="high" with intrinsic dimensions */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={heroImageSrc}
              alt="Hidangan Pecel Lele, Pecel Ayam Goreng, Nasi Uduk tabur bawang goreng, lalapan kemangi timun, dan cobek sambal terasi uleg dadakan di Pecel Lele Sido Mampir Mas Koko"
              width={1200}
              height={900}
              loading="eager"
              fetchPriority="high"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
