import Link from 'next/link';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  href?: string;
  compact?: boolean;
  className?: string;
}

export function BrandEmblem({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      width="36"
      height="36"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      {/* Two kemangi leaves behind chili */}
      <path
        d="M17 20C12 18 8 13 9 7C15 8 20 12 20 18"
        fill="#266341"
      />
      <path
        d="M14 23C9 23 5 20 4 15C9 15 14 17 16 21"
        fill="#2F7A50"
      />
      {/* Chili stem */}
      <path
        d="M27 11C28.5 8.5 30.5 7 32.5 6.5"
        stroke="#266341"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M23.5 13C25.5 10.5 28.5 10.5 30 13.5C28.5 14.5 25.5 15 23.5 13Z"
        fill="#266341"
      />
      {/* Curved sambal red chili */}
      <path
        d="M28.5 13.5C30.5 18.5 28.2 26.2 22.4 30.5C17.2 34.4 10.8 34.5 6.8 32.2C11.4 31.2 15.8 28.5 19 24.4C22 20.6 23.2 16.4 24.2 13.4C25.5 12.6 27.4 12.6 28.5 13.5Z"
        fill="#C4361D"
      />
      <path
        d="M25.4 17C25.2 20.5 23.5 24.3 20.4 27.1"
        stroke="#FAF6EF"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
    </svg>
  );
}

export function BrandLogo({
  variant = 'light',
  href = '/',
  compact = false,
  className,
}: BrandLogoProps) {
  const isDark = variant === 'dark';

  const inner = (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <BrandEmblem className={compact ? 'h-8 w-8' : 'h-9 w-9'} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-display font-extrabold tracking-tight',
            compact ? 'text-lg' : 'text-xl',
            isDark ? 'text-bg' : 'text-ink'
          )}
        >
          Sido Mampir
        </span>
        <span
          className={cn(
            'mt-1 text-[10px] font-semibold uppercase tracking-[0.12em]',
            isDark ? 'text-[#C8B9AA]' : 'text-ink-muted'
          )}
        >
          PECEL LELE MAS KOKO
        </span>
      </span>
    </span>
  );

  if (!href) return inner;
  return (
    <Link href={href} className="inline-flex items-center rounded-lg focus-visible:outline-accent">
      {inner}
    </Link>
  );
}
