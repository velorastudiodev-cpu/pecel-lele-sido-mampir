'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCopy,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { PlateCustomizerModal } from '@/components/order/PlateCustomizerModal';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { MenuImage } from '@/components/ui/MenuImage';
import { SPRING_SHEET, SPRING_SNAPPY, WARM_EASE } from '@/components/ui/MotionPrimitives';
import { isCustomizablePlateMenu } from '@/lib/plate-customizer';
import {
  buildWhatsAppUrl,
  formatPhoneDisplay,
  formatRupiah,
  formatTimeWIB,
} from '@/lib/format';
import { calculateEarnedPoints } from '@/lib/points';
import { MENU_CATEGORIES } from '@/lib/seed-data';
import { formatTableLabel, WARUNG_TABLES } from '@/lib/tables';
import type {
  Member,
  MenuCategory,
  MenuItem,
  Order,
  OrderStatus,
  OrderType,
  PaymentMethod,
  StoreSettings,
} from '@/lib/types';
import { cn } from '@/lib/utils';

interface CartEntry {
  key: string;
  menu: MenuItem;
  variantLabel: string;
  unitPriceIdr: number;
  qty: number;
}

interface SelfOrderClientProps {
  menus: MenuItem[];
  settings: StoreSettings;
  member: Member | null;
  initialTable: string | null;
  initialAddSlug: string | null;
}

const ORDER_STORAGE_KEY = 'smk_active_order_code';

const STATUS_STEPS: { key: OrderStatus; label: string; hint: string }[] = [
  { key: 'baru', label: 'Masuk Dapur', hint: 'Pesanan diterima HP Mas Koko & Ibu' },
  { key: 'dimasak', label: 'Sedang Dimasak', hint: 'Lauk digoreng & sambal diuleg dadakan' },
  { key: 'diantar', label: 'Siap Diantar', hint: 'Pesanan menuju meja / siap diambil' },
  { key: 'lunas', label: 'Lunas & Selesai', hint: 'Terima kasih sudah mampir' },
];

function getStatusIndex(status: OrderStatus): number {
  const idx = STATUS_STEPS.findIndex((s) => s.key === status);
  return idx === -1 ? 0 : idx;
}

function isMainDish(cat: MenuCategory): boolean {
  return cat === 'paket-nasi' || cat === 'lauk-saja';
}

export function SelfOrderClient({
  menus,
  settings,
  member,
  initialTable,
  initialAddSlug,
}: SelfOrderClientProps) {
  const [orderType, setOrderType] = useState<OrderType>('meja');
  const [tableNumber, setTableNumber] = useState<string>(initialTable ?? 'L1');
  // Keep table selection compact behind "Ganti Meja" so menus appear right above the fold after QR scan
  const [editingTable, setEditingTable] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<'semua' | MenuCategory>('semua');
  const [searchQuery, setSearchQuery] = useState('');

  const [cart, setCart] = useState<CartEntry[]>([]);
  const [plateModalMenu, setPlateModalMenu] = useState<MenuItem | null>(null);
  const [variantModalMenu, setVariantModalMenu] = useState<MenuItem | null>(null);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const [customerName, setCustomerName] = useState(member?.fullName ?? '');
  const [customerPhone, setCustomerPhone] = useState(
    member ? formatPhoneDisplay(member.phone) : ''
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qris');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [refreshingOrder, setRefreshingOrder] = useState(false);

  const lesehanTables = useMemo(() => WARUNG_TABLES.filter((t) => t.zone === 'lesehan'), []);
  const kursiTables = useMemo(() => WARUNG_TABLES.filter((t) => t.zone === 'kursi'), []);
  const currentTableLabel = formatTableLabel(tableNumber);

  const openVariantPicker = useCallback((menu: MenuItem) => {
    const defaults: Record<string, string> = {};
    for (const group of menu.variants) {
      if (group.options[0]) {
        defaults[group.group] = group.options[0].label;
      }
    }
    setSelectedVariants(defaults);
    setVariantModalMenu(menu);
  }, []);

  const addItemToCart = useCallback(
    (menu: MenuItem, variantLabel: string, unitPriceIdr: number) => {
      const key = `${menu.id}::${variantLabel}`;
      setCart((prev) => {
        const existing = prev.find((it) => it.key === key);
        if (existing) {
          return prev.map((it) => (it.key === key ? { ...it, qty: it.qty + 1 } : it));
        }
        return [...prev, { key, menu, variantLabel, unitPriceIdr, qty: 1 }];
      });
      toast.success(`${menu.name} ditambahkan ke keranjang.`);
    },
    []
  );

  // Support quick jump from homepage "Atur Piring" / "Pesan" button (?tambah=slug)
  useEffect(() => {
    if (!initialAddSlug) return;
    const found = menus.find((m) => m.slug === initialAddSlug && m.isAvailable);
    if (!found) return;
    const timer = window.setTimeout(() => {
      if (isCustomizablePlateMenu(found)) {
        setPlateModalMenu(found);
      } else if (found.variants.length > 0) {
        openVariantPicker(found);
      } else {
        addItemToCart(found, '', found.priceIdr);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialAddSlug, menus, openVariantPicker, addItemToCart]);

  // Restore last active order from localStorage if still open
  useEffect(() => {
    const savedCode = window.localStorage.getItem(ORDER_STORAGE_KEY);
    if (!savedCode) return;
    let cancelled = false;
    fetch(`/api/orders?code=${encodeURIComponent(savedCode)}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { order?: Order } | null) => {
        if (!cancelled && data?.order && data.order.status !== 'dibatalkan') {
          setActiveOrder(data.order);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  // Poll active order status every 5 seconds until finished
  useEffect(() => {
    if (!activeOrder || activeOrder.status === 'lunas' || activeOrder.status === 'dibatalkan') {
      return;
    }
    const id = window.setInterval(() => {
      fetch(`/api/orders?code=${encodeURIComponent(activeOrder.orderCode)}`, { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { order?: Order } | null) => {
          if (data?.order) setActiveOrder(data.order);
        })
        .catch(() => undefined);
    }, 5000);
    return () => window.clearInterval(id);
  }, [activeOrder]);

  useEffect(() => {
    if (!variantModalMenu && !mobileCartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setVariantModalMenu(null);
        setMobileCartOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [variantModalMenu, mobileCartOpen]);

  const filteredMenus = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menus.filter((m) => {
      const catOk = selectedCategory === 'semua' || m.category === selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
    });
  }, [menus, selectedCategory, searchQuery]);

  const flagshipMenus = useMemo(
    () => filteredMenus.filter((m) => isMainDish(m.category)),
    [filteredMenus]
  );
  const compactMenus = useMemo(
    () => filteredMenus.filter((m) => !isMainDish(m.category)),
    [filteredMenus]
  );

  const totalItems = useMemo(() => cart.reduce((acc, it) => acc + it.qty, 0), [cart]);
  const totalIdr = useMemo(
    () => cart.reduce((acc, it) => acc + it.unitPriceIdr * it.qty, 0),
    [cart]
  );
  const pointsPreview = useMemo(
    () => calculateEarnedPoints(totalIdr, paymentMethod, settings),
    [totalIdr, paymentMethod, settings]
  );

  function handleMenuClick(menu: MenuItem) {
    if (!menu.isAvailable) return;
    if (isCustomizablePlateMenu(menu)) {
      setPlateModalMenu(menu);
    } else if (menu.variants.length > 0) {
      openVariantPicker(menu);
    } else {
      addItemToCart(menu, '', menu.priceIdr);
    }
  }

  function handleConfirmVariant() {
    if (!variantModalMenu) return;
    const parts: string[] = [];
    let delta = 0;
    for (const group of variantModalMenu.variants) {
      const chosenLabel = selectedVariants[group.group] || group.options[0]?.label || '';
      if (chosenLabel) {
        parts.push(chosenLabel);
        const opt = group.options.find((o) => o.label === chosenLabel);
        if (opt) delta += opt.priceDelta;
      }
    }
    addItemToCart(variantModalMenu, parts.join(' · '), variantModalMenu.priceIdr + delta);
    setVariantModalMenu(null);
  }

  function updateQty(key: string, delta: number) {
    setCart((prev) =>
      prev
        .map((it) => (it.key === key ? { ...it, qty: it.qty + delta } : it))
        .filter((it) => it.qty > 0)
    );
  }

  async function handleRefreshActiveOrder() {
    if (!activeOrder) return;
    setRefreshingOrder(true);
    try {
      const res = await fetch(`/api/orders?code=${encodeURIComponent(activeOrder.orderCode)}`, {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { order: Order };
      setActiveOrder(data.order);
      toast.success('Status pesanan diperbarui.');
    } catch {
      toast.error('Gagal memperbarui status pesanan.');
    } finally {
      setRefreshingOrder(false);
    }
  }

  async function handleSubmitOrder(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    if (cart.length === 0) {
      setSubmitError('Keranjang masih kosong. Pilih Pecel Lele, Ayam, atau minuman dulu ya.');
      return;
    }

    // For quick table QR ordering, allow empty name by falling back to the table label
    const resolvedName =
      customerName.trim().length >= 2
        ? customerName.trim()
        : orderType === 'meja'
          ? `Tamu ${currentTableLabel}`
          : '';

    if (resolvedName.length < 2) {
      setSubmitError('Isi nama pemesan minimal 2 huruf untuk pesanan bungkus.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderType,
          tableNumber: orderType === 'meja' ? tableNumber : null,
          customerName: resolvedName,
          customerPhone: customerPhone.trim() || null,
          paymentMethod,
          notes: notes.trim(),
          items: cart.map((c) => ({
            menuId: c.menu.id,
            variantLabel: c.variantLabel,
            qty: c.qty,
          })),
        }),
      });
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setSubmitError(data.error ?? 'Gagal mengirim pesanan ke dapur.');
        setSubmitting(false);
        return;
      }

      setActiveOrder(data.order);
      window.localStorage.setItem(ORDER_STORAGE_KEY, data.order.orderCode);
      setCart([]);
      setNotes('');
      setMobileCartOpen(false);
      toast.success(
        data.order.orderType === 'meja'
          ? `Pesanan ${formatTableLabel(data.order.tableNumber)} masuk ke dapur Mas Koko!`
          : 'Pesanan Bungkus masuk ke dapur Mas Koko!'
      );
    } catch {
      setSubmitError('Koneksi terputus saat mengirim pesanan. Isi keranjangmu tetap aman, coba lagi.');
    } finally {
      setSubmitting(false);
    }
  }

  function buildOrderSummaryText(order: Order): string {
    const tempat =
      order.orderType === 'meja'
        ? formatTableLabel(order.tableNumber)
        : 'Bungkus / Bawa Pulang';
    const lines = [
      `Halo Mas Koko, ini ringkasan pesanan saya (${order.orderCode}):`,
      `Tempat: ${tempat}`,
      `Nama: ${order.customerName}`,
      ...order.items.map(
        (it) =>
          `- ${it.qty}x ${it.menuNameSnapshot}${it.variantLabel ? ` (${it.variantLabel})` : ''} = ${formatRupiah(it.subtotalIdr)}`
      ),
      `Total: ${formatRupiah(order.totalIdr)} (${order.paymentMethod === 'qris' ? 'QRIS Warung' : 'Tunai di Kasir'})`,
      order.notes ? `Catatan: ${order.notes}` : '',
    ].filter(Boolean);
    return lines.join('\n');
  }

  async function handleCopySummary(order: Order) {
    try {
      await navigator.clipboard.writeText(buildOrderSummaryText(order));
      toast.success('Ringkasan pesanan disalin.');
    } catch {
      toast.error('Tidak bisa menyalin di browser ini.');
    }
  }

  const cartPanelContent = (
    <form onSubmit={(e) => void handleSubmitOrder(e)} className="flex flex-col gap-4" noValidate>
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div>
          <h2 className="font-display text-lg font-bold text-ink">Keranjang &amp; Pembayaran</h2>
          <p className="text-xs text-ink-muted">
            {orderType === 'meja' ? `Untuk ${currentTableLabel}` : 'Pesanan Bungkus / Bawa Pulang'}
          </p>
        </div>
        {totalItems > 0 ? (
          <span className="tabular-nums rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-white">
            {totalItems} item
          </span>
        ) : null}
      </div>

      {cart.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-bg p-6 text-center">
          <ShoppingBag
            className="mx-auto h-7 w-7 text-ink-muted"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <p className="mt-2 font-display text-sm font-bold text-ink">Keranjang masih kosong</p>
          <p className="mt-1 text-xs text-ink-muted">
            Pilih Pecel Lele, Ayam, atau minuman dulu ya.
          </p>
        </div>
      ) : (
        <ul className="max-h-64 divide-y divide-border overflow-y-auto pr-1">
          <AnimatePresence initial={false}>
            {cart.map((entry) => (
              <motion.li
                key={entry.key}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: WARM_EASE }}
                className="flex items-start justify-between gap-3 overflow-hidden py-3 first:pt-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink">{entry.menu.name}</p>
                  {entry.variantLabel ? (
                    <p className="text-xs text-ink-muted">{entry.variantLabel}</p>
                  ) : null}
                  <p className="tabular-nums mt-0.5 text-xs font-semibold text-accent">
                    {formatRupiah(entry.unitPriceIdr * entry.qty)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateQty(entry.key, -1)}
                    aria-label={`Kurangi jumlah ${entry.menu.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-bg text-ink transition-transform hover:bg-surface-warm active:scale-90"
                  >
                    {entry.qty === 1 ? (
                      <Trash2 className="h-3.5 w-3.5 text-error" strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <Minus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    )}
                  </button>
                  <span className="tabular-nums min-w-[24px] text-center text-sm font-bold text-ink">
                    {entry.qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQty(entry.key, 1)}
                    aria-label={`Tambah jumlah ${entry.menu.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-bg text-ink transition-transform hover:bg-surface-warm active:scale-90"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <div className="space-y-3 border-t border-border pt-3">
        <div>
          <label htmlFor="order-customer-name" className="block text-xs font-semibold text-ink">
            Nama Pemesan {orderType === 'meja' ? '(opsional)' : '(wajib)'}
          </label>
          <input
            id="order-customer-name"
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder={
              orderType === 'meja' ? `Kosongkan = Tamu ${currentTableLabel}` : 'Contoh: Kang Dedi'
            }
            className="mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
          />
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label htmlFor="order-customer-phone" className="block text-xs font-semibold text-ink">
              No. HP Poin (opsional)
            </label>
            <input
              id="order-customer-phone"
              type="tel"
              inputMode="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="0812xxxx"
              className="mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
            />
          </div>

          <div>
            <label htmlFor="order-notes" className="block text-xs font-semibold text-ink">
              Catatan Dapur (opsional)
            </label>
            <input
              id="order-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Pedas sedang..."
              className="mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
            />
          </div>
        </div>

        <fieldset>
          <legend className="text-xs font-semibold text-ink">Pilih Metode Pembayaran</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPaymentMethod('tunai')}
              aria-pressed={paymentMethod === 'tunai'}
              className={cn(
                'flex min-h-12 flex-col items-start justify-center rounded-xl border p-3 text-left transition-colors',
                paymentMethod === 'tunai'
                  ? 'border-2 border-accent bg-accent/5 text-ink'
                  : 'border-border bg-bg text-ink-muted hover:text-ink'
              )}
            >
              <span className="flex items-center gap-1.5 text-xs font-bold text-ink">
                <Wallet className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
                Tunai di Kasir
              </span>
              <span className="mt-0.5 text-[11px] text-ink-muted">Bayar langsung</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('qris')}
              aria-pressed={paymentMethod === 'qris'}
              className={cn(
                'flex min-h-12 flex-col items-start justify-center rounded-xl border p-3 text-left transition-colors',
                paymentMethod === 'qris'
                  ? 'border-2 border-success bg-success-tint/60 text-ink'
                  : 'border-border bg-bg text-ink-muted hover:text-ink'
              )}
            >
              <span className="flex items-center gap-1.5 text-xs font-bold text-ink">
                <QrCode className="h-3.5 w-3.5 text-success" strokeWidth={1.75} aria-hidden="true" />
                QRIS Warung
              </span>
              <span className="mt-0.5 text-[11px] font-semibold text-success">
                {settings.qrisBonusEnabled
                  ? `+${settings.qrisBonusPoints} Bonus Poin`
                  : 'Scan QRIS Warung'}
              </span>
            </button>
          </div>
        </fieldset>

        {paymentMethod === 'qris' ? (
          <div className="rounded-2xl border border-success/30 bg-success-tint/40 p-3.5 text-xs text-ink">
            <p className="font-bold text-success">Pembayaran QRIS Statis Mas Koko</p>
            {settings.qrisImageUrl ? (
              <div className="mt-2.5 flex flex-col items-center rounded-xl border border-border bg-white p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.qrisImageUrl}
                  alt="Kode QRIS Statis Pecel Lele Sido Mampir Mas Koko"
                  width={220}
                  height={220}
                  className="h-48 w-48 object-contain"
                />
                <p className="tabular-nums mt-2 text-sm font-bold text-ink">
                  Total bayar: {formatRupiah(totalIdr)}
                </p>
              </div>
            ) : (
              <p className="mt-1 leading-relaxed text-ink-muted">
                Silakan scan QRIS Mas Koko yang terpasang di meja atau meja kasir sesuai total{' '}
                <strong className="tabular-nums text-ink">{formatRupiah(totalIdr)}</strong>, lalu
                tunjukkan bukti bayar ke kasir.
              </p>
            )}
          </div>
        ) : null}

        <div className="rounded-2xl border border-border bg-surface-warm/70 p-3.5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-ink">Total Pembayaran</span>
            <span className="tabular-nums font-display text-xl font-extrabold text-accent">
              {formatRupiah(totalIdr)}
            </span>
          </div>
          {totalIdr > 0 ? (
            <p className="tabular-nums mt-1 text-xs font-medium text-ink-muted">
              Estimasi poin member:{' '}
              <strong className="font-bold text-success">+{pointsPreview.totalPoints} Poin</strong>
              {pointsPreview.bonusPoints > 0 ? ' (termasuk bonus QRIS)' : ''}
            </p>
          ) : null}
        </div>

        {submitError ? (
          <div
            role="alert"
            className="rounded-xl border border-error/30 bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-error"
          >
            {submitError}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting || cart.length === 0}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-55"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Mengirim Pesanan...</span>
            </>
          ) : (
            <span>
              {paymentMethod === 'qris'
                ? 'Kirim Pesanan & Bayar QRIS'
                : 'Kirim Pesanan · Bayar Tunai'}
            </span>
          )}
        </button>
      </div>
    </form>
  );

  return (
    <div className="min-h-screen bg-bg pb-24 lg:pb-12">
      <header className="sticky top-0 z-30 border-b border-border bg-bg/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              aria-label="Kembali ke beranda"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-ink hover:bg-surface-warm lg:hidden"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <BrandLogo compact />
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={member ? '/member' : '/member/masuk'}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-warm sm:text-sm"
            >
              <QrCode className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
              <span>{member ? `${member.pointsBalance} Poin` : 'Member Poin'}</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="konten-utama" className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-10 lg:py-8">
        {/* Active order live status tracker */}
        <AnimatePresence>
          {activeOrder ? (
            <motion.section
              key={activeOrder.id}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: WARM_EASE }}
              aria-label="Status pesanan aktif"
              className="mb-6 rounded-3xl border-2 border-success/40 bg-surface p-5 sm:p-6"
            >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-tint px-3 py-1 text-xs font-bold text-success">
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    Pesanan Terkirim
                  </span>
                  <span className="font-mono text-xs font-bold text-ink">
                    {activeOrder.orderCode}
                  </span>
                  <span className="text-xs text-ink-muted">
                    · {formatTimeWIB(activeOrder.createdAt)}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-xl font-extrabold text-ink sm:text-2xl">
                  {activeOrder.orderType === 'meja'
                    ? `Pesanan ${formatTableLabel(activeOrder.tableNumber)} masuk ke dapur Mas Koko!`
                    : 'Pesanan Bungkus sudah masuk ke dapur Mas Koko!'}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Silakan duduk santai, pesanan segera dimasak dan diantar atas nama{' '}
                  <strong className="text-ink">{activeOrder.customerName}</strong>.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleRefreshActiveOrder()}
                  disabled={refreshingOrder}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-bg px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-warm"
                >
                  <RefreshCw
                    className={cn('h-3.5 w-3.5', refreshingOrder && 'animate-spin')}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Perbarui Status</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    window.localStorage.removeItem(ORDER_STORAGE_KEY);
                    setActiveOrder(null);
                  }}
                  className="inline-flex min-h-11 items-center rounded-xl bg-charcoal px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  Buat Pesanan Baru
                </button>
              </div>
            </div>

            {/* Instant payment callout right after submitting order */}
            {activeOrder.paymentMethod === 'qris' && activeOrder.status !== 'lunas' ? (
              <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-success/35 bg-success-tint/45 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-success">
                    Langkah Pembayaran QRIS
                  </p>
                  <p className="tabular-nums mt-0.5 font-display text-xl font-extrabold text-ink">
                    Total Bayar: {formatRupiah(activeOrder.totalIdr)}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Scan QRIS Mas Koko di kasir atau gambar samping, lalu tunjukkan bukti bayar
                    untuk konfirmasi lunas &amp; klaim bonus poin.
                  </p>
                </div>
                {settings.qrisImageUrl ? (
                  <div className="shrink-0 rounded-xl border border-border bg-white p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={settings.qrisImageUrl}
                      alt="QRIS Warung Sido Mampir Mas Koko"
                      width={120}
                      height={120}
                      className="h-28 w-28 object-contain"
                    />
                  </div>
                ) : null}
              </div>
            ) : null}

            <ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {STATUS_STEPS.map((step, idx) => {
                const currentIdx = getStatusIndex(activeOrder.status);
                const done = idx <= currentIdx;
                const active = idx === currentIdx;
                return (
                  <li
                    key={step.key}
                    className={cn(
                      'rounded-2xl border p-3',
                      active
                        ? 'border-accent bg-accent/5'
                        : done
                          ? 'border-success/30 bg-success-tint/40'
                          : 'border-border bg-bg'
                    )}
                  >
                    <p
                      className={cn(
                        'text-xs font-bold',
                        active ? 'text-accent' : done ? 'text-success' : 'text-ink-muted'
                      )}
                    >
                      0{idx + 1} · {step.label}
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-ink-muted">{step.hint}</p>
                  </li>
                );
              })}
            </ol>

            <div className="mt-5 flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-ink">
                <p className="font-semibold">
                  {activeOrder.items
                    .map(
                      (i) =>
                        `${i.qty}x ${i.menuNameSnapshot}${i.variantLabel ? ` (${i.variantLabel})` : ''}`
                    )
                    .join(', ')}
                </p>
                <p className="tabular-nums mt-0.5 text-xs text-ink-muted">
                  Total: <strong className="text-ink">{formatRupiah(activeOrder.totalIdr)}</strong>{' '}
                  · {activeOrder.paymentMethod === 'qris' ? 'QRIS Warung' : 'Tunai di Kasir'}
                  {activeOrder.pointsAwarded ? ' · Poin sudah masuk' : ''}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopySummary(activeOrder)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-bg px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-warm"
                >
                  <ClipboardCopy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Salin Ringkasan</span>
                </button>
                {(() => {
                  const waHref = buildWhatsAppUrl(
                    buildOrderSummaryText(activeOrder),
                    settings.whatsappNumber
                  );
                  if (!waHref) return null;
                  return (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-success px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                    >
                      <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      <span>Kirim ke WA Warung</span>
                    </a>
                  );
                })()}
              </div>
            </div>
          </motion.section>
        ) : null}
        </AnimatePresence>

        {/* Compact single-row table bar so menu appears immediately above the fold after QR scan */}
        <section className="rounded-2xl bg-charcoal px-4 py-3 text-bg sm:px-5 sm:py-3.5">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start sm:gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 px-3 py-1 text-xs font-extrabold text-gold">
                  <MapPin className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  {orderType === 'meja' ? currentTableLabel : 'Bungkus'}
                </span>
                <h1 className="font-display text-base font-extrabold text-white sm:text-lg">
                  {orderType === 'meja' ? 'Pilih Menu & Langsung Bayar' : 'Pesanan Bungkus'}
                </h1>
              </div>

              {!editingTable ? (
                <button
                  type="button"
                  onClick={() => setEditingTable(true)}
                  className="min-h-9 rounded-lg px-2 text-xs font-semibold text-[#DFD5C9] underline underline-offset-4 hover:text-white"
                >
                  Ganti Meja
                </button>
              ) : null}
            </div>

            <AnimatePresence>
              {editingTable ? (
                <motion.div
                  key="table-editor"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.2, ease: WARM_EASE }}
                  className="flex flex-wrap items-center gap-2 rounded-xl bg-white/10 p-2"
                >
                  <div className="inline-flex rounded-lg bg-charcoal/50 p-1">
                    <button
                      type="button"
                      onClick={() => setOrderType('meja')}
                      aria-pressed={orderType === 'meja'}
                      className={cn(
                        'min-h-9 rounded-md px-3 text-xs font-semibold transition-colors',
                        orderType === 'meja'
                          ? 'bg-accent text-white'
                          : 'text-[#DFD5C9] hover:text-white'
                      )}
                    >
                      Di Meja
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOrderType('bungkus');
                        setEditingTable(false);
                      }}
                      aria-pressed={orderType === 'bungkus'}
                      className={cn(
                        'min-h-9 rounded-md px-3 text-xs font-semibold transition-colors',
                        orderType === 'bungkus'
                          ? 'bg-accent text-white'
                          : 'text-[#DFD5C9] hover:text-white'
                      )}
                    >
                      Bungkus
                    </button>
                  </div>

                  {orderType === 'meja' ? (
                    <div className="flex items-center gap-2">
                      <label htmlFor="select-meja" className="sr-only">
                        Pilih Area &amp; Nomor Meja
                      </label>
                      <select
                        id="select-meja"
                        value={tableNumber}
                        onChange={(e) => {
                          setTableNumber(e.target.value);
                          setEditingTable(false);
                        }}
                        className="min-h-9 rounded-lg border border-white/25 bg-white px-2.5 py-1 text-xs font-bold text-ink sm:text-sm"
                      >
                        <optgroup label="Area Lesehan (6 Meja)">
                          {lesehanTables.map((t) => (
                            <option key={t.code} value={t.code}>
                              {t.label}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Meja Kursi (3 Meja)">
                          {kursiTables.map((t) => (
                            <option key={t.code} value={t.code}>
                              {t.label}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                      <button
                        type="button"
                        onClick={() => setEditingTable(false)}
                        className="min-h-9 rounded-lg bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25"
                      >
                        Selesai
                      </button>
                    </div>
                  ) : null}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </section>

        {/* Main split: 2-tier Menu Catalog (left 8 cols) + Sticky Cart (right 4 cols on desktop) */}
        <div id="daftar-menu-pesan" className="mt-4 grid grid-cols-1 gap-7 lg:mt-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div
                role="tablist"
                aria-label="Filter kategori menu pesan"
                className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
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
                          layoutId="order-menu-category-pill"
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

              <div className="relative w-full sm:w-52">
                <label htmlFor="cari-menu-pesan" className="sr-only">
                  Cari menu pesan
                </label>
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  id="cari-menu-pesan"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari menu..."
                  className="min-h-11 w-full rounded-full border border-border bg-surface py-2 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus-visible:ring-2 focus-visible:ring-accent/30"
                />
              </div>
            </div>

            {/* Stable minimum height keeps viewport scroll rock-solid across category switches */}
            <div className="mt-5 min-h-[60vh]">
              {filteredMenus.length === 0 ? (
                <motion.div
                  key="empty-order-menu"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, ease: WARM_EASE }}
                  className="rounded-2xl border border-border bg-surface p-8 text-center"
                >
                  <p className="font-display text-base font-bold text-ink">
                    Menu tidak ditemukan pada kategori ini.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('semua');
                      setSearchQuery('');
                    }}
                    className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white"
                  >
                    Tampilkan Semua Menu
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key={selectedCategory}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, ease: WARM_EASE }}
                  className="space-y-7"
                >
                  {/* Tier 1: Flagship main dishes */}
                  {flagshipMenus.length > 0 ? (
                    <div>
                      {selectedCategory === 'semua' ? (
                        <h2 className="mb-3 font-display text-base font-bold text-ink">
                          Hidangan Utama
                        </h2>
                      ) : null}
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {flagshipMenus.map((menu) => {
                          const inCartCount = cart
                            .filter((c) => c.menu.id === menu.id)
                            .reduce((acc, c) => acc + c.qty, 0);

                          return (
                            <motion.article
                              key={menu.id}
                              whileHover={{ y: -2 }}
                              transition={{ duration: 0.2, ease: WARM_EASE }}
                              className={cn(
                                'group flex flex-col rounded-2xl border border-border bg-surface p-3.5 transition-shadow hover:shadow-[0_6px_18px_rgba(31,24,20,0.07)]',
                                !menu.isAvailable && 'opacity-65'
                              )}
                            >
                              <MenuImage
                                src={menu.imageUrl}
                                alt={menu.name}
                                category={menu.category}
                                className="rounded-xl"
                              />
                              <div className="mt-3 flex flex-1 flex-col px-0.5">
                                <div className="flex items-center justify-between gap-2">
                                  {menu.badge ? (
                                    <span className="rounded-full bg-gold-tint px-2.5 py-0.5 text-xs font-bold text-gold-ink">
                                      {menu.badge}
                                    </span>
                                  ) : (
                                    <span />
                                  )}
                                  {inCartCount > 0 ? (
                                    <motion.span
                                      key={inCartCount}
                                      initial={{ scale: 0.8, opacity: 0.6 }}
                                      animate={{ scale: 1, opacity: 1 }}
                                      transition={SPRING_SNAPPY}
                                      className="tabular-nums rounded-full bg-success-tint px-2.5 py-0.5 text-xs font-bold text-success"
                                    >
                                      Di keranjang: {inCartCount}
                                    </motion.span>
                                  ) : null}
                                </div>

                                <h3 className="mt-1.5 font-display text-base font-bold text-ink">
                                  {menu.name}
                                </h3>
                                <p className="mt-1 flex-1 text-xs leading-relaxed text-ink-muted">
                                  {menu.description}
                                </p>

                                <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                                  <span className="tabular-nums font-display text-base font-extrabold text-accent">
                                    {formatRupiah(menu.priceIdr)}
                                    {menu.variants.some((g) => g.options.some((o) => o.priceDelta > 0))
                                      ? '+'
                                      : ''}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={!menu.isAvailable}
                                    onClick={() => handleMenuClick(menu)}
                                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-accent-hover active:scale-95 disabled:bg-surface-warm disabled:text-ink-muted"
                                  >
                                    {menu.isAvailable ? (
                                      <>
                                        <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                                        <span>Atur Piring</span>
                                      </>
                                    ) : (
                                      <span>Habis</span>
                                    )}
                                  </button>
                                </div>
                              </div>
                            </motion.article>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {/* Tier 2: Compact list rows for side dishes & drinks */}
                  {compactMenus.length > 0 ? (
                    <div>
                      {selectedCategory === 'semua' ? (
                        <h2 className="mb-3 font-display text-base font-bold text-ink">
                          Tambahan, Jeroan &amp; Minuman
                        </h2>
                      ) : null}
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {compactMenus.map((menu) => {
                          const inCartCount = cart
                            .filter((c) => c.menu.id === menu.id)
                            .reduce((acc, c) => acc + c.qty, 0);

                          return (
                            <article
                              key={menu.id}
                              className={cn(
                                'group flex items-center gap-3 rounded-2xl border border-border bg-surface p-2.5 pr-3 transition-shadow hover:shadow-[0_4px_12px_rgba(31,24,20,0.05)]',
                                !menu.isAvailable && 'opacity-65'
                              )}
                            >
                              <MenuImage
                                src={menu.imageUrl}
                                alt={menu.name}
                                category={menu.category}
                                variant="thumb"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <h3 className="truncate font-display text-sm font-bold text-ink">
                                    {menu.name}
                                  </h3>
                                  {inCartCount > 0 ? (
                                    <motion.span
                                      key={inCartCount}
                                      initial={{ scale: 0.78 }}
                                      animate={{ scale: 1 }}
                                      transition={SPRING_SNAPPY}
                                      className="tabular-nums shrink-0 rounded-full bg-success-tint px-2 py-0.5 text-[10px] font-bold text-success"
                                    >
                                      {inCartCount}x
                                    </motion.span>
                                  ) : null}
                                </div>
                                <p className="line-clamp-1 text-xs text-ink-muted">
                                  {menu.description}
                                </p>
                                <p className="tabular-nums mt-0.5 text-sm font-bold text-accent">
                                  {formatRupiah(menu.priceIdr)}
                                  {menu.variants.some((g) => g.options.some((o) => o.priceDelta > 0))
                                    ? '+'
                                    : ''}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={!menu.isAvailable}
                                onClick={() => handleMenuClick(menu)}
                                aria-label={`Tambah ${menu.name}`}
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-white transition-all hover:bg-accent-hover active:scale-90 disabled:bg-surface-warm disabled:text-ink-muted"
                              >
                                <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                              </button>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </motion.div>
              )}
            </div>
          </div>

          {/* Desktop sticky cart */}
          <aside className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-24 rounded-3xl border border-border bg-surface p-5">
              {cartPanelContent}
            </div>
          </aside>
        </div>
      </main>

      {/* Dedicated sticky floating checkout bar on mobile (replaces distracting general bottom nav) */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur-sm lg:hidden"
        style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {totalItems > 0 ? (
            <motion.button
              key="cart-bar-active"
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={SPRING_SNAPPY}
              whileTap={{ scale: 0.985 }}
              onClick={() => setMobileCartOpen(true)}
              className="flex min-h-13 w-full items-center justify-between gap-3 rounded-2xl bg-charcoal px-4 py-2.5 text-white shadow-md"
            >
              <div className="flex items-center gap-3">
                <motion.span
                  key={totalItems}
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  transition={SPRING_SNAPPY}
                  className="tabular-nums flex h-8 min-w-8 items-center justify-center rounded-xl bg-gold px-2 text-xs font-extrabold text-charcoal"
                >
                  {totalItems} item
                </motion.span>
                <div className="text-left leading-tight">
                  <p className="text-[11px] text-[#DFD5C9]">Total sementara</p>
                  <p className="tabular-nums font-display text-base font-extrabold text-white">
                    {formatRupiah(totalIdr)}
                  </p>
                </div>
              </div>
              <span className="inline-flex min-h-10 items-center rounded-xl bg-accent px-4 py-2 text-xs font-bold text-white">
                Pesan &amp; Bayar
              </span>
            </motion.button>
          ) : (
            <motion.div
              key="cart-bar-empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="flex items-center justify-between gap-3 text-xs text-ink-muted"
            >
              <span className="flex items-center gap-2 font-medium">
                <ShoppingBag className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                <span>
                  Pilih menu untuk{' '}
                  <strong className="text-ink">
                    {orderType === 'meja' ? currentTableLabel : 'Bungkus'}
                  </strong>
                </span>
              </span>
              <span className="tabular-nums font-semibold text-ink-muted">0 item</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Cart Sheet */}
      <AnimatePresence>
        {mobileCartOpen ? (
          <motion.div
            key="mobile-cart-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/60 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Laci keranjang pesanan"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileCartOpen(false);
            }}
          >
            <motion.div
              key="mobile-cart-sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={SPRING_SHEET}
              className="max-h-[88dvh] w-full overflow-y-auto rounded-t-3xl border-t border-border bg-surface p-5 pb-8"
            >
              <div className="mb-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setMobileCartOpen(false)}
                  aria-label="Tutup keranjang"
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-warm hover:text-ink"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
              {cartPanelContent}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Interactive Visual Plate Customizer for main dishes */}
      <PlateCustomizerModal
        menu={plateModalMenu}
        onClose={() => setPlateModalMenu(null)}
        onConfirm={(chosenMenu, chosenVariant, chosenPrice) => {
          addItemToCart(chosenMenu, chosenVariant, chosenPrice);
        }}
      />

      {/* Variant Picker Modal */}
      <AnimatePresence>
        {variantModalMenu ? (
          <motion.div
            key="variant-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/60 p-0 sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="variant-modal-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setVariantModalMenu(null);
            }}
          >
            <motion.div
              key="variant-modal-card"
              initial={{ opacity: 0, y: 36, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.98 }}
              transition={SPRING_SHEET}
              className="w-full max-w-md rounded-t-3xl border border-border bg-surface p-6 sm:rounded-3xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-warm text-accent">
                    <UtensilsCrossed className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div>
                    <h2
                      id="variant-modal-title"
                      className="font-display text-lg font-bold text-ink"
                    >
                      {variantModalMenu.name}
                    </h2>
                    <p className="tabular-nums text-xs font-semibold text-accent">
                      Harga dasar {formatRupiah(variantModalMenu.priceIdr)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setVariantModalMenu(null)}
                  aria-label="Tutup pilihan varian"
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-warm hover:text-ink"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>

              <div className="mt-5 space-y-4">
                {variantModalMenu.variants.map((group) => (
                  <fieldset key={group.group}>
                    <legend className="text-sm font-bold text-ink">{group.group}</legend>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {group.options.map((opt) => {
                        const active = selectedVariants[group.group] === opt.label;
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              setSelectedVariants((prev) => ({
                                ...prev,
                                [group.group]: opt.label,
                              }))
                            }
                            className={cn(
                              'min-h-11 rounded-xl border px-3 py-2 text-left text-sm font-semibold transition-all active:scale-[0.98]',
                              active
                                ? 'border-2 border-accent bg-accent/5 text-ink'
                                : 'border-border bg-bg text-ink-muted hover:text-ink'
                            )}
                          >
                            <span>{opt.label}</span>
                            {opt.priceDelta > 0 ? (
                              <span className="tabular-nums block text-xs text-accent">
                                +{formatRupiah(opt.priceDelta)}
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>

              <button
                type="button"
                onClick={handleConfirmVariant}
                className="mt-6 flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-accent-hover active:scale-[0.98]"
              >
                Masukkan ke Keranjang
              </button>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
