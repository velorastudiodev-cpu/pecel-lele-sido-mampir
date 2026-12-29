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
  variant?: 'card' | 'thumb';
  className?: string;
  priority?: boolean;
}

const CATEGORY_SURFACE: Record<MenuCategory, { bg: string; accent: string }> = {
  'paket-nasi': { bg: 'bg-[#EFE3D1]', accent: 'text-[#8F2815]' },
  'lauk-saja': { bg: 'bg-[#F2E7D8]', accent: 'text-[#8F2815]' },
  tambahan: { bg: 'bg-[#F3EBDD]', accent: 'text-[#7A4F0B]' },
  minuman: { bg: 'bg-[#E9F1EC]', accent: 'text-[#266341]' },
};

export function MenuImage({
  src,
  alt,
  category,
  variant = 'card',
  className,
  priority = false,
}: MenuImageProps) {
  const [failed, setFailed] = useState(false);
  const surface = CATEGORY_SURFACE[category];
  const isThumb = variant === 'thumb';

  if (src && !failed) {
    return (
      <div
        className={cn(
          'relative overflow-hidden bg-surface-warm',
          isThumb ? 'h-14 w-14 shrink-0 rounded-xl sm:h-16 sm:w-16' : 'aspect-[16/10] w-full',
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          width={isThumb ? 128 : 640}
          height={isThumb ? 128 : 400}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const Icon =
    category === 'minuman' ? CupSoda : category === 'paket-nasi' ? Flame : UtensilsCrossed;

  // Clean emblem-only fallback (no duplicated menu title/subtitle text inside the frame)
  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden',
        surface.bg,
        isThumb ? 'h-14 w-14 shrink-0 rounded-xl sm:h-16 sm:w-16' : 'aspect-[16/10] w-full',
        className
      )}
      role="img"
      aria-label={alt}
    >
      <Icon
        className={cn(isThumb ? 'h-5 w-5' : 'h-7 w-7', surface.accent)}
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </div>
  );
}
