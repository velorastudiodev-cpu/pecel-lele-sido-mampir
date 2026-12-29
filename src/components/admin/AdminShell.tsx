'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import {
  BellRing,
  Grid2x2,
  Info,
  ListChecks,
  LogOut,
  QrCode,
  ScanLine,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
import { BrandEmblem } from '@/components/ui/BrandLogo';
import type { StaffUser } from '@/lib/types';
import { cn } from '@/lib/utils';

interface AdminShellProps {
  staff: StaffUser;
  isLocalPreview: boolean;
  pendingOrdersCount?: number;
  pendingClaimsCount?: number;
  children: ReactNode;
}

export function AdminShell({
  staff,
  isLocalPreview,
  pendingOrdersCount = 0,
  pendingClaimsCount = 0,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const isAdmin = staff.role === 'admin';

  const navItems = isAdmin
    ? [
        {
          href: '/admin',
          label: 'Scan & Kasir',
          shortLabel: 'Kasir',
          icon: ScanLine,
          badge: pendingClaimsCount > 0 ? pendingClaimsCount : null,
        },
        {
          href: '/admin/pesanan',
          label: 'Pesanan Masuk',
          shortLabel: 'Pesanan',
          icon: BellRing,
          badge: pendingOrdersCount > 0 ? pendingOrdersCount : null,
        },
        {
          href: '/admin/menu',
          label: 'Kelola Menu',
          shortLabel: 'Menu',
          icon: ListChecks,
          badge: null,
        },
        {
          href: '/admin/qr-meja',
          label: 'QR Meja',
          shortLabel: 'QR Meja',
          icon: QrCode,
          badge: null,
        },
        {
          href: '/admin/aturan-poin',
          label: 'Aturan Poin',
          shortLabel: 'Aturan',
          icon: SlidersHorizontal,
          badge: null,
        },
      ]
    : [
        {
          href: '/admin/pesanan',
          label: 'Pesanan Masuk',
          shortLabel: 'Pesanan',
          icon: BellRing,
          badge: pendingOrdersCount > 0 ? pendingOrdersCount : null,
        },
      ];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/admin/auth', { method: 'DELETE' });
      toast.success('Sesi staf ditutup.');
      router.push('/admin/login');
      router.refresh();
    } catch {
      toast.error('Gagal keluar.');
      setLoggingOut(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-bg">
      {/* Desktop dark charcoal sidebar matching 06-app-kasir-panel.png */}
      <aside
        aria-label="Navigasi operasional warung"
        className="no-print hidden w-60 shrink-0 flex-col justify-between bg-charcoal text-bg lg:flex"
      >
        <div>
          <div className="flex items-center gap-2.5 border-b border-white/10 px-5 py-5">
            <BrandEmblem className="h-8 w-8" />
            <div className="leading-tight">
              <p className="font-display text-base font-extrabold text-white">
                {isAdmin ? 'Kasir Mas Koko' : 'Dapur Mas Koko'}
              </p>
              <p className="text-[11px] font-medium text-[#C8B9AA]">Panel Operasional</p>
            </div>
          </div>

          <nav className="mt-4 space-y-1.5 px-3">
            {navItems.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-11 items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors',
                    active
                      ? 'bg-accent text-white'
                      : 'text-[#DFD5C9] hover:bg-white/10 hover:text-white'
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge ? (
                    <span className="tabular-nums rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-charcoal">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="mt-6 border-t border-white/10 px-3 pt-4">
            <a
              href={
                process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
                'https://pecel-lele-sido-mampir.vercel.app'
              }
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#C8B9AA] hover:bg-white/10 hover:text-white"
            >
              <Grid2x2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Buka Web Pelanggan</span>
            </a>
          </div>
        </div>

        <div className="border-t border-white/10 px-4 py-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-[#DFD5C9]">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-success" />
            <span className="truncate">Aktif: {staff.fullName}</span>
          </p>
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            className="mt-2.5 flex min-h-11 w-full items-center gap-2 rounded-xl px-2 text-xs font-semibold text-[#C8B9AA] hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{loggingOut ? 'Keluar...' : 'Keluar'}</span>
          </button>
        </div>
      </aside>

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        {/* Mobile compact top bar */}
        <header className="no-print flex items-center justify-between border-b border-border bg-charcoal px-4 py-3 text-white lg:hidden">
          <div className="flex items-center gap-2.5">
            <BrandEmblem className="h-7 w-7" />
            <div className="leading-tight">
              <p className="font-display text-sm font-extrabold">
                {isAdmin ? 'Kasir Mas Koko' : 'Dapur Mas Koko'}
              </p>
              <p className="text-[11px] text-[#C8B9AA]">{staff.fullName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </header>

        {isLocalPreview ? (
          <div className="no-print border-b border-border bg-surface-warm/70 px-4 py-2 text-xs font-medium text-ink-muted sm:px-6">
            <p className="flex items-center gap-2">
              <Info className="h-3.5 w-3.5 shrink-0 text-gold-ink" strokeWidth={1.75} aria-hidden="true" />
              <span>
                Mode Simulasi Operasional · Data uji bersifat sementara hingga server kasir
                dihubungkan.
              </span>
            </p>
          </div>
        ) : null}

        <main id="konten-utama" className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>

      {/* Mobile bottom bar for HP Admin & HP Ibu */}
      <nav
        aria-label="Navigasi operasional ponsel"
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <ul
          className={cn(
            'grid h-16',
            navItems.length === 1 ? 'grid-cols-1' : 'grid-cols-5'
          )}
        >
          {navItems.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <li key={item.href} className="relative flex">
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex min-h-11 w-full flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold',
                    active ? 'text-accent' : 'text-ink-muted hover:text-ink'
                  )}
                >
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-accent"
                    />
                  ) : null}
                  <span className="relative">
                    <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.75} aria-hidden="true" />
                    {item.badge ? (
                      <span className="tabular-nums absolute -right-2.5 -top-1.5 min-w-[16px] rounded-full bg-accent px-1 text-center text-[10px] font-bold leading-4 text-white">
                        {item.badge}
                      </span>
                    ) : null}
                  </span>
                  <span className="truncate">{item.shortLabel}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
