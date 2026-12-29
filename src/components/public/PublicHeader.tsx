import Link from 'next/link';
import { QrCode } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { SmoothAnchor } from '@/components/ui/MotionPrimitives';
import { PwaInstallButton } from '@/components/ui/PwaInstallButton';
import type { Member } from '@/lib/types';

interface PublicHeaderProps {
  member: Member | null;
}

export function PublicHeader({ member }: PublicHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10">
        <BrandLogo compact className="md:hidden" />
        <BrandLogo className="hidden md:inline-flex" />

        <nav aria-label="Navigasi utama" className="hidden items-center gap-8 md:flex">
          <SmoothAnchor
            targetId="menu"
            className="min-h-11 inline-flex items-center text-[15px] font-semibold text-ink transition-colors hover:text-accent"
          >
            Menu
          </SmoothAnchor>
          <SmoothAnchor
            targetId="poin-hadiah"
            className="min-h-11 inline-flex items-center text-[15px] font-semibold text-ink transition-colors hover:text-accent"
          >
            Poin &amp; Hadiah
          </SmoothAnchor>
          <SmoothAnchor
            targetId="lokasi"
            className="min-h-11 inline-flex items-center text-[15px] font-semibold text-ink transition-colors hover:text-accent"
          >
            Lokasi
          </SmoothAnchor>
          <Link
            href="/pesan"
            prefetch
            className="min-h-11 inline-flex items-center text-[15px] font-semibold text-ink transition-colors hover:text-accent"
          >
            Pesan Meja
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          {member ? (
            <Link
              href="/member"
              prefetch
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-warm"
            >
              <QrCode className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
              <span className="tabular-nums">{member.pointsBalance} Poin</span>
            </Link>
          ) : (
            <Link
              href="/member/masuk"
              prefetch
              className="hidden min-h-11 items-center justify-center rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-warm sm:inline-flex"
            >
              Masuk Member
            </Link>
          )}
          <PwaInstallButton className="px-3.5 text-xs sm:px-4 sm:text-sm" />
        </div>
      </div>
    </header>
  );
}
