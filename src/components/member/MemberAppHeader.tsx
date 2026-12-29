'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { formatPhoneDisplay } from '@/lib/format';
import type { Member } from '@/lib/types';
import { cn } from '@/lib/utils';

interface MemberAppHeaderProps {
  member: Member;
  showPointsPill?: boolean;
}

export function MemberAppHeader({ member, showPointsPill = false }: MemberAppHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/member/logout', { method: 'POST' });
      toast.success('Berhasil keluar dari akun member.');
      router.push('/');
      router.refresh();
    } catch {
      toast.error('Gagal keluar. Coba lagi sebentar.');
      setLoggingOut(false);
    }
  }

  const navItems = [
    { href: '/member', label: 'Kartu Saya', active: pathname === '/member' },
    { href: '/member/tukar', label: 'Tukar Poin', active: pathname === '/member/tukar' },
    { href: '/member#riwayat', label: 'Riwayat', active: false },
    { href: '/#menu', label: 'Lihat Menu', active: false },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <BrandLogo compact className="md:hidden" />
        <BrandLogo className="hidden md:inline-flex" />

        <nav aria-label="Navigasi member" className="hidden items-center gap-7 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch
              aria-current={item.active ? 'page' : undefined}
              className={cn(
                'relative inline-flex min-h-11 items-center text-[15px] font-semibold transition-colors',
                item.active ? 'text-ink' : 'text-ink-muted hover:text-ink'
              )}
            >
              {item.label}
              {item.active ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-3 h-[3px] rounded-full bg-accent"
                />
              ) : null}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {showPointsPill ? (
            <span className="tabular-nums whitespace-nowrap rounded-full border border-gold/40 bg-gold-tint px-3 py-1 text-xs font-bold text-gold-ink sm:px-3.5 sm:py-1.5 sm:text-sm">
              {member.pointsBalance} Poin
            </span>
          ) : (
            <span className="hidden whitespace-nowrap rounded-full border border-border bg-surface-warm/70 px-3.5 py-1.5 text-xs font-semibold text-ink sm:inline-flex">
              {member.fullName} · {formatPhoneDisplay(member.phone)}
            </span>
          )}
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold text-accent transition-colors hover:bg-surface-warm disabled:opacity-60 sm:px-3 sm:text-sm"
          >
            <LogOut className="h-4 w-4 sm:hidden" strokeWidth={1.75} aria-hidden="true" />
            <span>{loggingOut ? 'Keluar...' : 'Keluar'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
