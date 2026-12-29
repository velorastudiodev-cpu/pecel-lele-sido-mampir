'use client';

import { useState } from 'react';
import { CupSoda, Flame, UtensilsCrossed } from 'lucide-react';
import type { MenuCategory } from '@/lib/types';
import { cn } from '@/lib/utils';

interface MenuImageProps {
  src: string | null;
  alt: string;
  category: MenuCategory;
  localFileHint?: string;
  className?: string;
  priority?: boolean;
}

const CATEGORY_META: Record<
  MenuCategory,
  { label: string; bg: string; plate: string; accent: string }
> = {
  'paket-nasi': {
    label: 'Paket Lengkap + Sambal Uleg',
    bg: 'bg-[#EFE3D1]',
    plate: 'bg-[#DFCCB1]',
    accent: 'text-[#8F2815]',
  },
  'lauk-saja': {
    label: 'Lauk Goreng + Lalapan',
    bg: 'bg-[#F2E7D8]',
    plate: 'bg-[#E5D3BA]',
    accent: 'text-[#8F2815]',
  },
  tambahan: {
    label: 'Gorengan & Pendamping',
    bg: 'bg-[#F3EBDD]',
    plate: 'bg-[#E7DAC3]',
    accent: 'text-[#7A4F0B]',
  },
  minuman: {
    label: 'Minuman Segar',
    bg: 'bg-[#E9F1EC]',
    plate: 'bg-[#D5E5DB]',
    accent: 'text-[#266341]',
  },
};

export function MenuImage({
  src,
  alt,
  category,
  localFileHint,
  className,
  priority = false,
}: MenuImageProps) {
  const [failed, setFailed] = useState(false);
  const meta = CATEGORY_META[category];

  if (src && !failed) {
    return (
      <div className={cn('relative aspect-[16/10] w-full overflow-hidden bg-surface-warm', className)}>
        {/* Native img ensures both local drop-in and Supabase Storage URLs load reliably with explicit sizing */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          width={640}
          height={400}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  const Icon =
    category === 'minuman' ? CupSoda : category === 'paket-nasi' ? Flame : UtensilsCrossed;

  return (
    <div
      className={cn(
        'relative flex aspect-[16/10] w-full flex-col items-center justify-center overflow-hidden px-4 text-center',
        meta.bg,
        className
      )}
      role="img"
      aria-label={`Slot foto menu ${alt}`}
    >
      <div
        className={cn(
          'flex h-14 w-14 items-center justify-center rounded-full border border-border/80',
          meta.plate
        )}
      >
        <Icon className={cn('h-6 w-6', meta.accent)} strokeWidth={1.75} aria-hidden="true" />
      </div>
      <p className="mt-2.5 line-clamp-1 font-display text-sm font-bold text-ink">{alt}</p>
      <p className="mt-0.5 text-xs font-medium text-ink-muted">{meta.label}</p>
      {localFileHint ? (
        <span className="sr-only">Slot foto lokal: /images/menu/{localFileHint}</span>
      ) : null}
    </div>
  );
}
