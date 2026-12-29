'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Plus, RotateCcw, UtensilsCrossed, X } from 'lucide-react';
import { SPRING_SHEET, SPRING_SNAPPY, WARM_EASE } from '@/components/ui/MotionPrimitives';
import { formatRupiah } from '@/lib/format';
import {
  computeMenuVariantDelta,
  getPlateMainDishVisual,
  PLATE_RICE_DELTA_IDR,
  PLATE_TAHU_TEMPE_DELTA_IDR,
} from '@/lib/plate-customizer';
import type { MenuItem } from '@/lib/types';
import { cn } from '@/lib/utils';

interface PlateCustomizerModalProps {
  menu: MenuItem | null;
  onClose: () => void;
  onConfirm: (menu: MenuItem, variantLabel: string, unitPriceIdr: number) => void;
}

export function PlateCustomizerModal({ menu, onClose, onConfirm }: PlateCustomizerModalProps) {
  const defaultWithRice = menu?.category === 'paket-nasi';

  const [chickenCut, setChickenCut] = useState<'Paha' | 'Dada'>('Paha');
  const [includeRice, setIncludeRice] = useState<boolean>(defaultWithRice);
  const [riceType, setRiceType] = useState<'Nasi Uduk' | 'Nasi Putih'>('Nasi Uduk');
  const [includeSambal, setIncludeSambal] = useState<boolean>(true);
  const [includeLalapan, setIncludeLalapan] = useState<boolean>(true);
  const [includeTahuTempe, setIncludeTahuTempe] = useState<boolean>(false);

  // Sync defaults whenever a different menu opens
  useEffect(() => {
    if (!menu) return;
    const t = window.setTimeout(() => {
      setChickenCut('Paha');
      setIncludeRice(menu.category === 'paket-nasi');
      setRiceType('Nasi Uduk');
      setIncludeSambal(true);
      setIncludeLalapan(true);
      setIncludeTahuTempe(false);
    }, 0);
    return () => window.clearTimeout(t);
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menu, onClose]);

  const dishVisual = useMemo(() => (menu ? getPlateMainDishVisual(menu) : null), [menu]);

  const variantLabel = useMemo(() => {
    if (!menu || !dishVisual) return '';
    const parts: string[] = [];
    if (dishVisual.hasChickenCut) {
      parts.push(chickenCut);
    }
    if (includeRice) {
      parts.push(riceType);
    } else {
      parts.push('Tanpa Nasi');
    }
    if (!includeSambal) {
      parts.push('Tanpa Sambal');
    }
    if (!includeLalapan) {
      parts.push('Tanpa Lalapan');
    }
    if (includeTahuTempe) {
      parts.push('+ Tahu & Tempe');
    }
    return parts.join(' · ');
  }, [menu, dishVisual, chickenCut, includeRice, riceType, includeSambal, includeLalapan, includeTahuTempe]);

  const finalPriceIdr = useMemo(() => {
    if (!menu) return 0;
    return Math.max(1000, menu.priceIdr + computeMenuVariantDelta(menu, variantLabel));
  }, [menu, variantLabel]);

  function handleResetPlate() {
    if (!menu) return;
    setChickenCut('Paha');
    setIncludeRice(menu.category === 'paket-nasi');
    setRiceType('Nasi Uduk');
    setIncludeSambal(true);
    setIncludeLalapan(true);
    setIncludeTahuTempe(false);
  }

  return (
    <AnimatePresence>
      {menu && dishVisual ? (
        <motion.div
          key="plate-customizer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/65 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="plate-customizer-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="plate-customizer-sheet"
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 28, scale: 0.98 }}
            transition={SPRING_SHEET}
            className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-border bg-surface sm:rounded-3xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-warm text-accent">
                  <UtensilsCrossed className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="plate-customizer-title"
                    className="font-display text-lg font-extrabold leading-tight text-ink sm:text-xl"
                  >
                    Atur Isi Piring · {menu.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Ketuk langsung lauk di piring atau centang daftar di bawah untuk mengatur porsi.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleResetPlate}
                  aria-label="Kembalikan isi piring bawaan"
                  title="Reset ke porsi bawaan"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-warm hover:text-ink"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup pengaturan isi piring"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-warm hover:text-ink"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
              {/* Interactive Top-Down Woven Plate Stage */}
              <div
                aria-label="Pratinjau visual isi piring"
                className="relative mx-auto aspect-[16/10] w-full max-w-[540px] select-none overflow-hidden rounded-3xl border border-[#4A3527] bg-gradient-to-br from-[#5A3F2E] via-[#463022] to-[#322117] shadow-inner"
              >
                {/* Subtle wood grain lines on table */}
                <svg
                  viewBox="0 0 640 400"
                  className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
                  aria-hidden="true"
                >
                  <line x1="0" y1="68" x2="640" y2="62" stroke="#1F120A" strokeWidth="2" />
                  <line x1="0" y1="185" x2="640" y2="192" stroke="#1F120A" strokeWidth="1.5" />
                  <line x1="0" y1="312" x2="640" y2="306" stroke="#1F120A" strokeWidth="2" />
                </svg>

                {/* Status chip top-left */}
                <div className="pointer-events-none absolute left-3 top-3 z-20 rounded-full bg-charcoal/75 px-3 py-1 text-[11px] font-semibold text-[#F4EAE0] backdrop-blur-xs">
                  Ketuk item untuk pasang / lepas
                </div>

                {/* Woven Rattan Plate + Brown Food Paper Base (Left-Center) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[5%] top-[8%] h-[84%] w-[63%] rounded-full border-[10px] border-[#9E6B3B] bg-[#C9A479] shadow-[0_14px_28px_rgba(18,10,5,0.45),inset_0_0_0_3px_#7A4E28]"
                >
                  {/* Woven rim dashed texture */}
                  <div className="absolute -inset-[7px] rounded-full border-2 border-dashed border-[#D9A76E]/70" />
                  {/* Inner brown oil-paper liner */}
                  <div className="absolute inset-[6%] rounded-[46%_54%_50%_50%] bg-gradient-to-br from-[#DFC39F] via-[#D2B087] to-[#BE9668] shadow-inner" />
                </div>

                {/* LAYER 1: Lalapan Segar (Top-Left of Plate) */}
                <button
                  type="button"
                  onClick={() => setIncludeLalapan((v) => !v)}
                  aria-pressed={includeLalapan}
                  aria-label={includeLalapan ? 'Hilangkan Lalapan Segar dari piring' : 'Tambahkan Lalapan Segar ke piring'}
                  className="group absolute left-[11%] top-[14%] z-10 h-[35%] w-[24%] rounded-[48%_52%_45%_55%] focus-visible:outline-2 focus-visible:outline-gold"
                >
                  {/* Always-present Dashed Silhouette Blueprint */}
                  <svg
                    viewBox="0 0 140 120"
                    className={cn(
                      'h-full w-full transition-opacity duration-200',
                      includeLalapan ? 'opacity-25' : 'opacity-100'
                    )}
                    aria-hidden="true"
                  >
                    {/* Organic leaf + cucumber slices dashed contour */}
                    <path
                      d="M36 22 C60 8, 108 16, 122 48 C132 72, 114 106, 80 108 C46 112, 16 96, 14 66 C12 42, 20 30, 36 22 Z"
                      fill="rgba(31, 24, 20, 0.14)"
                      stroke="#4E3824"
                      strokeWidth="2.4"
                      strokeDasharray="6 5"
                    />
                    <circle
                      cx="54"
                      cy="74"
                      r="17"
                      fill="none"
                      stroke="#4E3824"
                      strokeWidth="1.6"
                      strokeDasharray="4 4"
                      opacity="0.7"
                    />
                    <circle
                      cx="84"
                      cy="62"
                      r="15"
                      fill="none"
                      stroke="#4E3824"
                      strokeWidth="1.6"
                      strokeDasharray="4 4"
                      opacity="0.7"
                    />
                  </svg>

                  {/* Ghost missing label */}
                  <AnimatePresence>
                    {!includeLalapan ? (
                      <motion.span
                        key="lalapan-ghost-label"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.2 }}
                        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-1 text-center"
                      >
                        <span className="rounded-md bg-charcoal/80 px-1.5 py-0.5 text-[10px] font-bold leading-tight text-[#FAF6EF]">
                          Tanpa Lalapan
                        </span>
                      </motion.span>
                    ) : null}
                  </AnimatePresence>

                  {/* Actual Food Layer */}
                  <AnimatePresence>
                    {includeLalapan ? (
                      <motion.div
                        key="lalapan-food"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.82, filter: 'blur(3px)' }}
                        transition={SPRING_SNAPPY}
                        className="absolute inset-[4%] overflow-hidden rounded-[48%_52%_45%_55%] border-2 border-[#E7D3B6]/80 shadow-[0_6px_14px_rgba(31,24,20,0.32)] transition-transform group-hover:scale-[1.03]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/menu/plate-lalapan.jpg"
                          alt="Lalapan kemangi, timun, dan kol segar"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-charcoal/80 px-2 py-0.5 text-[9.5px] font-bold text-white">
                          Lalapan
                        </span>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </button>

                {/* LAYER 2: Gundukan Nasi Uduk / Putih (Bottom-Left of Plate) */}
                <button
                  type="button"
                  onClick={() => setIncludeRice((v) => !v)}
                  aria-pressed={includeRice}
                  aria-label={includeRice ? 'Hilangkan Nasi dari piring' : 'Tambahkan Nasi ke piring'}
                  className="group absolute bottom-[14%] left-[12%] z-10 h-[40%] w-[26%] rounded-full focus-visible:outline-2 focus-visible:outline-gold"
                >
                  {/* Always-present Dashed Rice Dome Silhouette */}
                  <svg
                    viewBox="0 0 140 140"
                    className={cn(
                      'h-full w-full transition-opacity duration-200',
                      includeRice ? 'opacity-25' : 'opacity-100'
                    )}
                    aria-hidden="true"
                  >
                    <circle
                      cx="70"
                      cy="70"
                      r="62"
                      fill="rgba(31, 24, 20, 0.14)"
                      stroke="#4E3824"
                      strokeWidth="2.6"
                      strokeDasharray="7 5"
                    />
                    <circle
                      cx="70"
                      cy="70"
                      r="44"
                      fill="none"
                      stroke="#4E3824"
                      strokeWidth="1.5"
                      strokeDasharray="4 5"
                      opacity="0.65"
                    />
                    {/* Small garnish oval outline in center of rice mound */}
                    <ellipse
                      cx="70"
                      cy="66"
                      rx="18"
                      ry="12"
                      fill="none"
                      stroke="#4E3824"
                      strokeWidth="1.4"
                      strokeDasharray="3 3"
                      opacity="0.6"
                    />
                  </svg>

                  {/* Ghost Missing Rice Label */}
                  <AnimatePresence>
                    {!includeRice ? (
                      <motion.span
                        key="rice-ghost-label"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.2 }}
                        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-1 text-center"
                      >
                        <span className="rounded-md bg-charcoal/85 px-2 py-0.5 text-[10px] font-bold leading-tight text-[#FAF6EF]">
                          Tanpa Nasi
                        </span>
                        <span className="mt-0.5 rounded bg-[#4E3824]/85 px-1.5 py-0.5 text-[9px] font-semibold text-[#F6E6D0]">
                          {menu.category === 'paket-nasi' ? '-Rp 5rb' : '+Rp 5rb'}
                        </span>
                      </motion.span>
                    ) : null}
                  </AnimatePresence>

                  {/* Actual Rice Layer */}
                  <AnimatePresence>
                    {includeRice ? (
                      <motion.div
                        key="rice-food"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.82, filter: 'blur(3px)' }}
                        transition={SPRING_SNAPPY}
                        className="absolute inset-[4%] overflow-hidden rounded-full border-2 border-[#FFF8EE]/90 shadow-[0_8px_18px_rgba(31,24,20,0.36)] transition-transform group-hover:scale-[1.03]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/menu/plate-nasi.jpg"
                          alt={riceType}
                          className={cn(
                            'h-full w-full object-cover transition-all duration-300',
                            riceType === 'Nasi Putih' && 'brightness-[1.09] saturate-[0.55]'
                          )}
                        />
                        <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-charcoal/80 px-2 py-0.5 text-[9.5px] font-bold text-white">
                          {riceType}
                        </span>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </button>

                {/* LAYER 3: Lauk Utama (Center-Right of Plate - Always Included) */}
                <div className="absolute left-[37%] top-[12%] z-10 h-[53%] w-[28%]">
                  <motion.div
                    key={menu.id}
                    initial={{ opacity: 0.85, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={SPRING_SNAPPY}
                    className="relative h-full w-full overflow-hidden rounded-[44%_56%_48%_52%] border-2 border-[#F4DFBE]/90 shadow-[0_10px_22px_rgba(31,24,20,0.42)]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={dishVisual.imageSrc}
                      alt={dishVisual.shortLabel}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                      {dishVisual.hasChickenCut ? `Ayam ${chickenCut}` : dishVisual.shortLabel}
                    </span>
                  </motion.div>
                </div>

                {/* LAYER 4: Slot Opsional Tahu & Tempe (Bottom-Right inside Plate) */}
                <button
                  type="button"
                  onClick={() => setIncludeTahuTempe((v) => !v)}
                  aria-pressed={includeTahuTempe}
                  aria-label={includeTahuTempe ? 'Hilangkan tambahan Tahu & Tempe' : 'Tambahkan Tahu & Tempe (+Rp 2.000)'}
                  className="group absolute bottom-[9%] left-[40%] z-10 h-[23%] w-[22%] rounded-2xl focus-visible:outline-2 focus-visible:outline-gold"
                >
                  {/* Dashed Rectangular Silhouette for Tahu + Tempe */}
                  <svg
                    viewBox="0 0 140 80"
                    className={cn(
                      'h-full w-full transition-opacity duration-200',
                      includeTahuTempe ? 'opacity-20' : 'opacity-100'
                    )}
                    aria-hidden="true"
                  >
                    <rect
                      x="6"
                      y="6"
                      width="128"
                      height="68"
                      rx="16"
                      fill="rgba(31, 24, 20, 0.14)"
                      stroke="#4E3824"
                      strokeWidth="2.4"
                      strokeDasharray="6 5"
                    />
                  </svg>

                  <AnimatePresence>
                    {!includeTahuTempe ? (
                      <motion.span
                        key="tahu-ghost-label"
                        initial={{ opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.92 }}
                        transition={{ duration: 0.18 }}
                        className="pointer-events-none absolute inset-0 flex items-center justify-center px-1 text-center"
                      >
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-charcoal/80 px-1.5 py-0.5 text-[9.5px] font-bold text-[#FAF6EF]">
                          <Plus className="h-2.5 w-2.5 text-gold" aria-hidden="true" />
                          Tahu Tempe
                        </span>
                      </motion.span>
                    ) : null}
                  </AnimatePresence>

                  <AnimatePresence>
                    {includeTahuTempe ? (
                      <motion.div
                        key="tahu-food"
                        initial={{ opacity: 0, scale: 0.78 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8, filter: 'blur(3px)' }}
                        transition={SPRING_SNAPPY}
                        className="absolute inset-[4%] overflow-hidden rounded-2xl border-2 border-[#F4DFBE]/90 shadow-[0_6px_14px_rgba(31,24,20,0.35)] transition-transform group-hover:scale-[1.04]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/menu/tahu-tempe.jpg"
                          alt="Tahu dan Tempe Goreng hangat"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-charcoal/80 px-2 py-0.5 text-[9px] font-bold text-gold">
                          +Tahu Tempe
                        </span>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </button>

                {/* LAYER 5: Cobek Sambal Terasi (Right Side of Table, Beside Plate) */}
                <button
                  type="button"
                  onClick={() => setIncludeSambal((v) => !v)}
                  aria-pressed={includeSambal}
                  aria-label={includeSambal ? 'Hilangkan Sambal Terasi' : 'Tambahkan Sambal Terasi'}
                  className="group absolute bottom-[16%] right-[5%] z-10 h-[44%] w-[27%] rounded-full focus-visible:outline-2 focus-visible:outline-gold"
                >
                  {/* Always-present Dashed Cobek Silhouette */}
                  <svg
                    viewBox="0 0 150 150"
                    className={cn(
                      'h-full w-full transition-opacity duration-200',
                      includeSambal ? 'opacity-25' : 'opacity-100'
                    )}
                    aria-hidden="true"
                  >
                    <circle
                      cx="75"
                      cy="75"
                      r="66"
                      fill="rgba(250, 246, 239, 0.08)"
                      stroke="#DFC39F"
                      strokeWidth="2.6"
                      strokeDasharray="7 5"
                    />
                    <circle
                      cx="75"
                      cy="75"
                      r="48"
                      fill="none"
                      stroke="#DFC39F"
                      strokeWidth="1.6"
                      strokeDasharray="4 4"
                      opacity="0.7"
                    />
                  </svg>

                  <AnimatePresence>
                    {!includeSambal ? (
                      <motion.span
                        key="sambal-ghost-label"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.2 }}
                        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-1 text-center"
                      >
                        <span className="rounded-md bg-charcoal/85 px-2 py-0.5 text-[10px] font-bold text-[#FAF6EF]">
                          Tanpa Sambal
                        </span>
                      </motion.span>
                    ) : null}
                  </AnimatePresence>

                  <AnimatePresence>
                    {includeSambal ? (
                      <motion.div
                        key="sambal-food"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.82, filter: 'blur(3px)' }}
                        transition={SPRING_SNAPPY}
                        className="absolute inset-[4%] overflow-hidden rounded-full border-2 border-[#6B5A4D] shadow-[0_12px_22px_rgba(10,6,3,0.55)] transition-transform group-hover:scale-[1.04]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/menu/plate-sambal.jpg"
                          alt="Cobek Sambal Terasi Uleg Dadakan"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-charcoal/85 px-2 py-0.5 text-[9.5px] font-bold text-white">
                          Sambal Terasi
                        </span>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </button>
              </div>

              {/* Chicken Cut Selector (only for Pecel Ayam) */}
              {dishVisual.hasChickenCut ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-bg px-4 py-3">
                  <span className="text-sm font-bold text-ink">Potongan Ayam</span>
                  <div className="inline-flex gap-1.5">
                    {(['Paha', 'Dada'] as const).map((cut) => (
                      <button
                        key={cut}
                        type="button"
                        aria-pressed={chickenCut === cut}
                        onClick={() => setChickenCut(cut)}
                        className={cn(
                          'min-h-10 rounded-xl px-4 text-xs font-bold transition-all active:scale-95',
                          chickenCut === cut
                            ? 'bg-accent text-white'
                            : 'border border-border bg-surface text-ink hover:bg-surface-warm'
                        )}
                      >
                        {cut}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Interactive Checklist Controls */}
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {/* 1. Nasi Toggle + Rice Type */}
                <div
                  className={cn(
                    'flex flex-col justify-between gap-2 rounded-2xl border p-3.5 transition-colors',
                    includeRice
                      ? 'border-accent/40 bg-surface'
                      : 'border-dashed border-border bg-bg/70'
                  )}
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={includeRice}
                    onClick={() => setIncludeRice((v) => !v)}
                    className="flex w-full items-center justify-between gap-2 text-left"
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors',
                          includeRice
                            ? 'border-accent bg-accent text-white'
                            : 'border-ink-muted/40 bg-surface'
                        )}
                      >
                        {includeRice ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
                      </span>
                      <span className="text-sm font-bold text-ink">Nasi</span>
                    </span>
                    <span className="tabular-nums text-xs font-bold text-accent">
                      {menu.category === 'paket-nasi'
                        ? includeRice
                          ? 'Termasuk'
                          : `-${formatRupiah(PLATE_RICE_DELTA_IDR)}`
                        : includeRice
                          ? `+${formatRupiah(PLATE_RICE_DELTA_IDR)}`
                          : 'Tanpa Nasi'}
                    </span>
                  </button>

                  {includeRice ? (
                    <div className="flex gap-1.5 pl-8">
                      {(['Nasi Uduk', 'Nasi Putih'] as const).map((rt) => (
                        <button
                          key={rt}
                          type="button"
                          aria-pressed={riceType === rt}
                          onClick={() => setRiceType(rt)}
                          className={cn(
                            'min-h-8 flex-1 rounded-lg px-2.5 text-xs font-semibold transition-colors',
                            riceType === rt
                              ? 'bg-charcoal text-white'
                              : 'border border-border bg-bg text-ink-muted hover:text-ink'
                          )}
                        >
                          {rt}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* 2. Sambal Terasi Toggle */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={includeSambal}
                  onClick={() => setIncludeSambal((v) => !v)}
                  className={cn(
                    'flex min-h-14 items-center justify-between gap-2 rounded-2xl border p-3.5 text-left transition-colors',
                    includeSambal
                      ? 'border-accent/40 bg-surface'
                      : 'border-dashed border-border bg-bg/70'
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors',
                        includeSambal
                          ? 'border-accent bg-accent text-white'
                          : 'border-ink-muted/40 bg-surface'
                      )}
                    >
                      {includeSambal ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-ink">Sambal Terasi</span>
                      <span className="block text-[11px] text-ink-muted">Uleg dadakan + limau</span>
                    </span>
                  </span>
                  <span className="text-xs font-semibold text-ink-muted">
                    {includeSambal ? 'Termasuk' : 'Tanpa Sambal'}
                  </span>
                </button>

                {/* 3. Lalapan Toggle */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={includeLalapan}
                  onClick={() => setIncludeLalapan((v) => !v)}
                  className={cn(
                    'flex min-h-14 items-center justify-between gap-2 rounded-2xl border p-3.5 text-left transition-colors',
                    includeLalapan
                      ? 'border-accent/40 bg-surface'
                      : 'border-dashed border-border bg-bg/70'
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors',
                        includeLalapan
                          ? 'border-accent bg-accent text-white'
                          : 'border-ink-muted/40 bg-surface'
                      )}
                    >
                      {includeLalapan ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-ink">Lalapan Segar</span>
                      <span className="block text-[11px] text-ink-muted">Kemangi, timun, kol</span>
                    </span>
                  </span>
                  <span className="text-xs font-semibold text-ink-muted">
                    {includeLalapan ? 'Termasuk' : 'Tanpa Lalapan'}
                  </span>
                </button>

                {/* 4. Optional Extra Tahu & Tempe */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={includeTahuTempe}
                  onClick={() => setIncludeTahuTempe((v) => !v)}
                  className={cn(
                    'flex min-h-14 items-center justify-between gap-2 rounded-2xl border p-3.5 text-left transition-colors',
                    includeTahuTempe
                      ? 'border-gold bg-gold-tint/45'
                      : 'border-dashed border-border bg-bg/70'
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors',
                        includeTahuTempe
                          ? 'border-gold bg-gold text-charcoal'
                          : 'border-ink-muted/40 bg-surface'
                      )}
                    >
                      {includeTahuTempe ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-ink">Tahu &amp; Tempe</span>
                      <span className="block text-[11px] text-ink-muted">1 tahu + 1 tempe hangat</span>
                    </span>
                  </span>
                  <span className="tabular-nums text-xs font-bold text-gold-ink">
                    +{formatRupiah(PLATE_TAHU_TEMPE_DELTA_IDR)}
                  </span>
                </button>
              </div>
            </div>

            {/* Sticky Bottom Confirm Bar */}
            <div className="border-t border-border bg-surface-warm/50 px-5 py-4 sm:px-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink-muted">{variantLabel}</p>
                  <motion.p
                    key={finalPriceIdr}
                    initial={{ opacity: 0.7, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, ease: WARM_EASE }}
                    className="tabular-nums font-display text-2xl font-extrabold text-accent"
                  >
                    {formatRupiah(finalPriceIdr)}
                  </motion.p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onConfirm(menu, variantLabel, finalPriceIdr);
                    onClose();
                  }}
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-6 py-3 text-sm font-bold text-white transition-all hover:bg-accent-hover active:scale-[0.98] sm:w-auto"
                >
                  Masukkan ke Keranjang
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
