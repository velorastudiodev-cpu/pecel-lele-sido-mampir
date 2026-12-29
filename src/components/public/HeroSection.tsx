'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { SmoothAnchor, WARM_EASE } from '@/components/ui/MotionPrimitives';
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
    <section className="mx-auto max-w-7xl px-4 pb-6 pt-5 sm:px-6 sm:pb-12 sm:pt-10 lg:px-10 lg:pb-16 lg:pt-14">
      <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12 lg:gap-12">
        {/* Left text column (top on mobile, left on desktop) */}
        <div className="lg:col-span-6">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: WARM_EASE }}
            className="inline-flex items-center gap-2 text-xs font-semibold text-ink sm:text-sm"
          >
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                status.isOpen ? 'bg-success' : 'bg-ink-muted'
              }`}
            />
            <span>{status.label}</span>
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.05, ease: WARM_EASE }}
            className="mt-3 font-display text-[30px] font-extrabold leading-[1.1] tracking-[-0.025em] text-ink sm:mt-4 sm:text-[46px] lg:text-[56px] lg:leading-[1.06]"
          >
            Lele Juara, Sambal Uleg Dadakan, Luas untuk Keluarga.
          </motion.h1>

          {/* Appetizing Hero photo visible right above the fold on mobile Android (keeps LCP fast) */}
          <motion.div
            initial={{ opacity: 0.94, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: WARM_EASE }}
            className="mt-4 overflow-hidden rounded-2xl border border-border bg-surface-warm lg:hidden"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={heroImageSrc}
              alt="Hidangan Pecel Lele, Pecel Ayam Goreng, Nasi Uduk tabur bawang goreng, lalapan kemangi timun, dan cobek sambal terasi uleg dadakan di Pecel Lele Sido Mampir Mas Koko"
              width={1200}
              height={900}
              loading="eager"
              fetchPriority="high"
              className="aspect-[16/10] w-full object-cover"
            />
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1, ease: WARM_EASE }}
            className="mt-4 max-w-xl text-[14.5px] leading-[1.6] text-ink-muted sm:mt-5 sm:text-base"
          >
            Pecel lele, pecel ayam potong empat, bebek goreng, hingga nasi uduk hangat. Bayar QRIS
            atau tunai, kumpulkan poin, dan tukar langsung jadi menu gratis di kasir.
          </motion.p>

          {/* Single focused CTA on mobile to avoid overlapping CTAs; dual CTA on tablet/desktop */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15, ease: WARM_EASE }}
            className="mt-5 flex flex-col gap-3 sm:mt-7 sm:flex-row sm:items-center"
          >
            <SmoothAnchor
              targetId="menu"
              className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-accent-hover active:scale-[0.98] sm:text-[15px]"
            >
              Lihat Menu &amp; Harga
            </SmoothAnchor>
            {member ? (
              <Link
                href="/member"
                className="hidden min-h-12 items-center justify-center rounded-xl border border-border bg-surface px-6 py-3 text-sm font-semibold text-ink transition-all hover:bg-surface-warm active:scale-[0.98] sm:inline-flex sm:text-[15px]"
              >
                Kartu Poin Saya ({member.pointsBalance} Poin)
              </Link>
            ) : (
              <Link
                href="/member/masuk"
                className="hidden min-h-12 items-center justify-center rounded-xl border border-border bg-surface px-6 py-3 text-sm font-semibold text-ink transition-all hover:bg-surface-warm active:scale-[0.98] sm:inline-flex sm:text-[15px]"
              >
                Daftar Member Poin
              </Link>
            )}
          </motion.div>

          <motion.dl
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.2, ease: WARM_EASE }}
            className="mt-6 grid grid-cols-3 gap-2.5 border-t border-border pt-4 sm:mt-9 sm:gap-0 sm:pt-6"
          >
            <div className="sm:pr-5">
              <dt className="tabular-nums font-display text-sm font-bold text-ink sm:text-base">
                Mulai Rp 15rb
              </dt>
              <dd className="mt-0.5 text-[11px] leading-snug text-ink-muted sm:text-[13px]">
                Termasuk sambal &amp; lalapan
              </dd>
            </div>
            <div className="border-l border-border pl-2.5 sm:px-5">
              <dt className="tabular-nums font-display text-sm font-bold text-ink sm:text-base">
                {formatRupiah(settings.pointUnitIdr)} = 1 Poin
              </dt>
              <dd className="mt-0.5 text-[11px] leading-snug text-ink-muted sm:text-[13px]">
                Tukar tatap muka di kasir
              </dd>
            </div>
            <div className="border-l border-border pl-2.5 sm:pl-5">
              <dt className="font-display text-sm font-bold text-ink sm:text-base">Tempat Luas</dt>
              <dd className="mt-0.5 text-[11px] leading-snug text-ink-muted sm:text-[13px]">
                Nyaman makan keluarga
              </dd>
            </div>
          </motion.dl>
        </div>

        {/* Desktop Hero photograph */}
        <motion.div
          initial={{ opacity: 0.94, scale: 1.02 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, ease: WARM_EASE }}
          className="hidden lg:col-span-6 lg:block"
        >
          <div className="overflow-hidden rounded-3xl border border-border bg-surface-warm shadow-[0_10px_32px_rgba(31,24,20,0.08)]">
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
        </motion.div>
      </div>
    </section>
  );
}
