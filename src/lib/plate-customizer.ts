import type { MenuItem } from './types';

export const PLATE_RICE_DELTA_IDR = 5000;
export const PLATE_TAHU_TEMPE_DELTA_IDR = 2000;

export function isCustomizablePlateMenu(menu: MenuItem): boolean {
  return menu.category === 'paket-nasi' || menu.category === 'lauk-saja';
}

export function getPlateMainDishVisual(menu: MenuItem): {
  imageSrc: string;
  shortLabel: string;
  hasChickenCut: boolean;
} {
  if (menu.slug.includes('ayam')) {
    return {
      imageSrc: '/images/menu/plate-ayam.jpg',
      shortLabel: 'Ayam Goreng',
      hasChickenCut: true,
    };
  }
  if (menu.slug.includes('bebek')) {
    return {
      imageSrc: '/images/menu/plate-bebek.jpg',
      shortLabel: 'Bebek Goreng',
      hasChickenCut: false,
    };
  }
  return {
    imageSrc: '/images/menu/plate-lele.jpg',
    shortLabel: 'Lele Goreng',
    hasChickenCut: false,
  };
}

/**
 * Computes deterministic server-side & client-side price delta for both
 * standard menu variants and Interactive Plate Customizer selections.
 */
export function computeMenuVariantDelta(menu: MenuItem, variantLabel: string): number {
  if (!variantLabel) return 0;
  const parts = variantLabel
    .split('·')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  let delta = 0;

  // Standard configured variant options (e.g., Usus Goreng Sedang/Besar)
  for (const group of menu.variants) {
    for (const opt of group.options) {
      if (parts.includes(opt.label.toLowerCase())) {
        delta += opt.priceDelta;
        break;
      }
    }
  }

  // Plate Customizer server-validated adjustments
  if (isCustomizablePlateMenu(menu)) {
    const hasNoRice = parts.includes('tanpa nasi');
    const hasRice = parts.includes('nasi uduk') || parts.includes('nasi putih');
    const hasTahuTempe = parts.includes('+ tahu & tempe');

    if (menu.category === 'paket-nasi' && hasNoRice) {
      delta -= PLATE_RICE_DELTA_IDR;
    } else if (menu.category === 'lauk-saja' && hasRice) {
      delta += PLATE_RICE_DELTA_IDR;
    }

    if (hasTahuTempe) {
      delta += PLATE_TAHU_TEMPE_DELTA_IDR;
    }
  }

  return delta;
}
