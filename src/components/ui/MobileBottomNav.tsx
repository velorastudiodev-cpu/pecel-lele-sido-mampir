'use client';

import { useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Gift, Loader2, QrCode, ShoppingBag, User, UtensilsCrossed } from 'lucide-react';
import { SPRING_SNAPPY, scrollToSectionId } from '@/components/ui/MotionPrimitives';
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
  const [navTarget, setNavTarget] = useState<{ fromPath: string; label: string } | null>(null);
  const pendingLabel = navTarget && navTarget.fromPath === pathname ? navTarget.label : null;

  const isLoggedIn = memberPoints !== null;

  const items = [
    {
      href: '/#menu',
      label: 'Menu',
      icon: UtensilsCrossed,
      active: pathname === '/',
      badge: null as string | null,
      highlight: false,
      inPageTargetId: pathname === '/' ? 'menu' : null,
    },
    {
      href: '/pesan',
      label: 'Pesan',
      icon: ShoppingBag,
      active: pathname.startsWith('/pesan'),
      badge: cartCount > 0 ? String(cartCount) : null,
      highlight: false,
      inPageTargetId: null,
    },
    {
      // Give guests a distinct destination (points & rewards section) so Poin & QR never collides with Akun (/member/masuk)
      href: isLoggedIn ? '/member/tukar' : '/#poin-hadiah',
      label: 'Poin & QR',
      icon: isLoggedIn ? Gift : QrCode,
      active: pathname === '/member/tukar',
      badge: isLoggedIn ? `${memberPoints}` : null,
      highlight: hasRedeemableReward,
      inPageTargetId: !isLoggedIn && pathname === '/' ? 'poin-hadiah' : null,
    },
    {
      href: isLoggedIn ? '/member' : '/member/masuk',
      label: 'Akun',
      icon: User,
      active: pathname === '/member' || pathname === '/member/masuk',
      badge: null,
      highlight: false,
      inPageTargetId: null,
    },
  ];

  function handleNavClick(
    e: MouseEvent<HTMLAnchorElement>,
    item: (typeof items)[number]
  ) {
    if (item.inPageTargetId && scrollToSectionId(item.inPageTargetId)) {
      e.preventDefault();
      setNavTarget(null);
      return;
    }
    const targetPath = item.href.split('#')[0] || '/';
    if (targetPath !== pathname) {
      setNavTarget({ fromPath: pathname, label: item.label });
    }
  }

  return (
    <nav
      aria-label="Navigasi utama ponsel"
      className="no-print pointer-events-auto fixed inset-x-0 bottom-0 z-50 border-t border-border bg-surface/98 backdrop-blur-sm md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {pendingLabel ? (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[2px] bg-accent/80"
        />
      ) : null}
      <ul className="grid h-16 grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;
          const isPending = pendingLabel === item.label;
          return (
            <li key={item.label} className="relative flex">
              <Link
                href={item.href}
                prefetch
                onClick={(e) => handleNavClick(e, item)}
                aria-current={item.active ? 'page' : undefined}
                className={cn(
                  'relative flex min-h-11 w-full flex-col items-center justify-center gap-0.5 px-1 text-xs font-medium transition-colors active:scale-95',
                  item.active || isPending
                    ? 'font-bold text-accent'
                    : 'text-ink-muted hover:text-ink'
                )}
              >
                {item.active ? (
                  <motion.span
                    layoutId="mobile-bottom-nav-indicator"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-4 top-0 h-[3px] rounded-b-full bg-accent"
                  />
                ) : null}
                <span className="relative flex items-center justify-center">
                  {isPending ? (
                    <Loader2 className="h-5 w-5 animate-spin text-accent" aria-hidden="true" />
                  ) : (
                    <Icon
                      className="h-5 w-5"
                      strokeWidth={item.active ? 2.2 : 1.75}
                      aria-hidden="true"
                    />
                  )}
                  {item.badge ? (
                    <span
                      className={cn(
                        'tabular-nums pointer-events-none absolute -right-3 -top-1.5 min-w-[18px] rounded-full px-1 text-center text-[10px] font-bold leading-[18px]',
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
