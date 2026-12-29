'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Plus, Search, ShoppingBag, X } from 'lucide-react';
import { MenuImage } from '@/components/ui/MenuImage';
import { FadeInUp, SPRING_SNAPPY, WARM_EASE } from '@/components/ui/MotionPrimitives';
import { formatRupiah } from '@/lib/format';
import { MENU_CATEGORIES } from '@/lib/seed-data';
import type { MenuCategory, MenuItem } from '@/lib/types';
import { cn } from '@/lib/utils';

interface MenuCatalogSectionProps {
  menus: MenuItem[];
}

const LAUK_COMPANION_NOTE: Record<string, string> = {
  'paket-pecel-lele': 'Lauk saja Rp 15.000',
  'paket-pecel-ayam': 'Lauk saja Rp 18.000',
  'paket-bebek': 'Lauk saja Rp 28.000',
};

function formatMenuPriceLabel(menu: MenuItem): string {
  const deltas = menu.variants.flatMap((v) => v.options.map((o) => o.priceDelta));
  const maxDelta = deltas.length > 0 ? Math.max(...deltas) : 0;
  if (maxDelta > 0) {
    return `${formatRupiah(menu.priceIdr)} - ${(menu.priceIdr + maxDelta).toLocaleString('id-ID')}`;
  }
  return formatRupiah(menu.priceIdr);
}

function isMainDish(cat: MenuCategory): boolean {
  return cat === 'paket-nasi' || cat === 'lauk-saja';
}

export function MenuCatalogSection({ menus }: MenuCatalogSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<'semua' | MenuCategory>('semua');
  const [query, setQuery] = useState('');

  const filteredMenus = useMemo(() => {
    const cleanQuery = query.trim().toLowerCase();
    return menus.filter((item) => {
      const catMatch = selectedCategory === 'semua' || item.category === selectedCategory;
      if (!catMatch) return false;
      if (!cleanQuery) return true;
      return (
        item.name.toLowerCase().includes(cleanQuery) ||
        item.description.toLowerCase().includes(cleanQuery)
      );
    });
  }, [menus, selectedCategory, query]);

  const flagshipItems = useMemo(
    () => filteredMenus.filter((m) => isMainDish(m.category)),
    [filteredMenus]
  );
  const compactItems = useMemo(
    () => filteredMenus.filter((m) => !isMainDish(m.category)),
    [filteredMenus]
  );

  return (
    <section
      id="menu"
      className="scroll-mt-20 mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-16"
    >
      <FadeInUp className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="font-display text-[26px] font-bold leading-[1.18] tracking-[-0.02em] text-ink sm:text-[34px]">
            Menu Andalan &amp; Daftar Harga
          </h2>
          <p className="mt-1.5 text-[14.5px] text-ink-muted sm:text-base">
            Semua lauk utama sudah termasuk Sambal Terasi Uleg Dadakan &amp; Lalapan segar.
          </p>
        </div>

        <div className="relative w-full sm:w-60">
          <label htmlFor="cari-menu-publik" className="sr-only">
            Cari nama menu
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            id="cari-menu-publik"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari lele, bebek, es jeruk..."
            className="min-h-11 w-full rounded-full border border-border bg-surface py-2 pl-10 pr-9 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus-visible:ring-2 focus-visible:ring-accent/30"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Hapus pencarian menu"
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-surface-warm hover:text-ink"
            >
              <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </FadeInUp>

      <div
        role="tablist"
        aria-label="Filter kategori menu"
        className="no-scrollbar mt-5 flex items-center gap-2 overflow-x-auto pb-1"
      >
        {MENU_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat.id)}
              className={cn(
                'relative min-h-11 shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                active
                  ? 'text-white'
                  : 'border border-border bg-surface text-ink hover:bg-surface-warm'
              )}
            >
              {active ? (
                <motion.span
                  layoutId="home-menu-category-pill"
                  transition={SPRING_SNAPPY}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-accent"
                />
              ) : null}
              <span className="relative z-10">{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Stable minimum height prevents viewport from snapping upward when switching to shorter categories */}
      <div className="mt-6 min-h-[60vh]">
        {filteredMenus.length === 0 ? (
          <motion.div
            key="empty-menu"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: WARM_EASE }}
            className="rounded-2xl border border-border bg-surface p-8 text-center"
          >
            <p className="font-display text-lg font-bold text-ink">
              Belum ada menu yang cocok pada kategori ini.
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              Coba hapus kata pencarian atau tampilkan semua menu warung Mas Koko.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('semua');
                setQuery('');
              }}
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              Tampilkan Semua Menu
            </button>
          </motion.div>
        ) : (
          <motion.div
            key={selectedCategory}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, ease: WARM_EASE }}
            className="space-y-8"
          >
            {/* Tier 1: Flagship main dishes (Paket Nasi & Lauk Saja) in appetizing photographic 3x2 grid */}
            {flagshipItems.length > 0 ? (
              <div>
                {selectedCategory === 'semua' ? (
                  <h3 className="mb-3.5 font-display text-lg font-bold text-ink">
                    Hidangan Utama (Paket &amp; Lauk)
                  </h3>
                ) : null}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {flagshipItems.map((item, idx) => {
                    const companion = LAUK_COMPANION_NOTE[item.slug];
                    return (
                      <motion.article
                        key={item.id}
                        initial={{ opacity: 0, y: 12 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 'some' }}
                        transition={{ duration: 0.34, delay: Math.min(idx * 0.04, 0.2), ease: WARM_EASE }}
                        whileHover={{ y: -3 }}
                        className={cn(
                          'group flex flex-col rounded-2xl border border-border bg-surface p-3.5 transition-shadow hover:shadow-[0_6px_20px_rgba(31,24,20,0.08)]',
                          !item.isAvailable && 'opacity-70'
                        )}
                      >
                        <MenuImage
                          src={item.imageUrl}
                          alt={item.name}
                          category={item.category}
                          localFileHint={item.localImageFile}
                          className="rounded-xl"
                        />

                        <div className="mt-3.5 flex flex-1 flex-col px-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {item.badge ? (
                              <span className="inline-flex rounded-full bg-gold-tint px-2.5 py-0.5 text-xs font-bold text-gold-ink">
                                {item.badge}
                              </span>
                            ) : null}
                            {!item.isAvailable ? (
                              <span className="inline-flex rounded-full bg-surface-warm px-2.5 py-0.5 text-xs font-semibold text-error">
                                Habis Sementara
                              </span>
                            ) : null}
                          </div>

                          <h4 className="mt-1.5 font-display text-lg font-bold leading-snug text-ink">
                            {item.name}
                          </h4>
                          <p className="mt-1 flex-1 text-sm leading-relaxed text-ink-muted">
                            {item.description}
                          </p>

                          <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                            <div>
                              <p className="tabular-nums text-[17px] font-bold text-accent">
                                {formatMenuPriceLabel(item)}
                              </p>
                              {companion ? (
                                <p className="tabular-nums text-xs font-medium text-ink-muted">
                                  {companion}
                                </p>
                              ) : null}
                            </div>

                            {item.isAvailable ? (
                              <Link
                                href={`/pesan?tambah=${encodeURIComponent(item.slug)}`}
                                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-bg px-3.5 py-2 text-xs font-semibold text-ink transition-all hover:border-accent hover:bg-accent hover:text-white active:scale-95"
                              >
                                <ShoppingBag
                                  className="h-3.5 w-3.5"
                                  strokeWidth={1.75}
                                  aria-hidden="true"
                                />
                                <span>Atur Piring</span>
                              </Link>
                            ) : (
                              <span className="text-xs font-semibold text-ink-muted">Habis</span>
                            )}
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Tier 2: Compact rows for Tambahan, Jeroan & Minuman (cuts mobile scroll >50%, zero orphan grid) */}
            {compactItems.length > 0 ? (
              <div>
                {selectedCategory === 'semua' ? (
                  <div className="mb-3.5 flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-ink">
                      Tambahan, Jeroan &amp; Minuman
                    </h3>
                    <span className="text-xs font-semibold text-ink-muted">
                      {compactItems.length} pilihan
                    </span>
                  </div>
                ) : null}
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {compactItems.map((item, idx) => (
                    <motion.article
                      key={item.id}
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 'some' }}
                      transition={{ duration: 0.28, delay: Math.min(idx * 0.02, 0.16), ease: WARM_EASE }}
                      whileHover={{ y: -2 }}
                      className={cn(
                        'group flex items-center gap-3 rounded-2xl border border-border bg-surface p-2.5 pr-3 transition-shadow hover:shadow-[0_4px_14px_rgba(31,24,20,0.06)]',
                        !item.isAvailable && 'opacity-65'
                      )}
                    >
                      <MenuImage
                        src={item.imageUrl}
                        alt={item.name}
                        category={item.category}
                        variant="thumb"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h4 className="truncate font-display text-[15px] font-bold text-ink">
                            {item.name}
                          </h4>
                          {!item.isAvailable ? (
                            <span className="shrink-0 rounded-full bg-surface-warm px-2 py-0.5 text-[10px] font-bold text-error">
                              Habis
                            </span>
                          ) : null}
                        </div>
                        <p className="line-clamp-1 text-xs text-ink-muted">{item.description}</p>
                        <p className="tabular-nums mt-0.5 text-sm font-bold text-accent">
                          {formatMenuPriceLabel(item)}
                        </p>
                      </div>
                      {item.isAvailable ? (
                        <Link
                          href={`/pesan?tambah=${encodeURIComponent(item.slug)}`}
                          aria-label={`Pesan ${item.name}`}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-bg text-ink transition-all hover:border-accent hover:bg-accent hover:text-white active:scale-95"
                        >
                          <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        </Link>
                      ) : null}
                    </motion.article>
                  ))}
                </div>
              </div>
            ) : null}
          </motion.div>
        )}
      </div>

      <div className="mt-6 rounded-2xl border border-border bg-surface-warm px-5 py-3.5 text-sm leading-relaxed text-ink">
        <strong className="font-bold">Tambahan Satuan:</strong> Tahu / Tempe Rp 1.000 · Nasi Putih
        / Uduk Rp 5.000 · Tambah Sambal Rp 3.000 · Sambal + Lalapan Rp 4.000
      </div>
    </section>
  );
}
