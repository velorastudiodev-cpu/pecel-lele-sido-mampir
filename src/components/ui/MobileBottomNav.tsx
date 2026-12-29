'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Gift, QrCode, ShoppingBag, User, UtensilsCrossed } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MobileBottomNavProps {
  cartCount?: number;
  memberPoints?: number | null;
  hasRedeemableReward?: boolean;
}

export function MobileBottomNav({
  cartCount = 0,
  memberPoints = null,
  hasRedeemableReward = false,
}: MobileBottomNavProps) {
  const pathname = usePathname();

  const items = [
    {
      href: '/',
      label: 'Menu',
      icon: UtensilsCrossed,
      active: pathname === '/',
      badge: null as string | null,
      highlight: false,
    },
    {
      href: '/pesan',
      label: 'Pesan',
      icon: ShoppingBag,
      active: pathname.startsWith('/pesan'),
      badge: cartCount > 0 ? String(cartCount) : null,
      highlight: false,
    },
    {
      href: memberPoints !== null ? '/member/tukar' : '/member/masuk',
      label: 'Poin & QR',
      icon: memberPoints !== null ? Gift : QrCode,
      active: pathname === '/member/tukar',
      badge: memberPoints !== null ? `${memberPoints}` : null,
      highlight: hasRedeemableReward,
    },
    {
      href: memberPoints !== null ? '/member' : '/member/masuk',
      label: 'Akun',
      icon: User,
      active: pathname === '/member' || pathname === '/member/masuk',
      badge: null,
      highlight: false,
    },
  ];

  return (
    <nav
      aria-label="Navigasi utama ponsel"
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur-sm md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <ul className="grid h-16 grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.label} className="relative flex">
              <Link
                href={item.href}
                aria-current={item.active ? 'page' : undefined}
                className={cn(
                  'relative flex min-h-11 w-full flex-col items-center justify-center gap-0.5 px-1 text-xs font-medium transition-colors',
                  item.active ? 'font-bold text-accent' : 'text-ink-muted hover:text-ink'
                )}
              >
                {item.active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-4 top-0 h-[3px] rounded-b-full bg-accent"
                  />
                ) : null}
                <span className="relative flex items-center justify-center">
                  <Icon className="h-5 w-5" strokeWidth={item.active ? 2.2 : 1.75} aria-hidden="true" />
                  {item.badge ? (
                    <span
                      className={cn(
                        'tabular-nums absolute -right-3 -top-1.5 min-w-[18px] rounded-full px-1 text-center text-[10px] font-bold leading-[18px]',
                        item.highlight
                          ? 'bg-gold text-charcoal'
                          : 'bg-accent text-white'
                      )}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </span>
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
