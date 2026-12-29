'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  ClipboardCopy,
  Flame,
  RefreshCw,
  Sun,
  Truck,
  Volume2,
} from 'lucide-react';
import { toast } from 'sonner';
import { SPRING_SNAPPY, WARM_EASE } from '@/components/ui/MotionPrimitives';
import { formatRupiah, formatTimeWIB } from '@/lib/format';
import {
  clampBellVolume,
  getNotificationPermissionState,
  playOrderBell,
  requestOrderNotificationPermission,
  showOrderSystemNotification,
  unlockOrderAudio,
  type BellVolumeLevel,
} from '@/lib/sound';
import { getBrowserSupabaseClient } from '@/lib/supabase/client';
import { formatTableLabel } from '@/lib/tables';
import type { Order, OrderStatus, StaffRole } from '@/lib/types';
import { cn } from '@/lib/utils';

interface RealtimeOrdersBoardProps {
  initialOrders: Order[];
  staffRole: StaffRole;
}

const FILTER_TABS: { id: 'semua' | OrderStatus; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'baru', label: 'Baru Masuk' },
  { id: 'dimasak', label: 'Dimasak' },
  { id: 'diantar', label: 'Siap Antar' },
  { id: 'lunas', label: 'Lunas' },
];

const BELL_STORAGE_KEY = 'smk_kitchen_bell_enabled';
const BELL_VOLUME_STORAGE_KEY = 'smk_kitchen_bell_volume';

const BELL_VOLUME_PRESETS: { value: BellVolumeLevel; label: string }[] = [
  { value: 0.55, label: 'Sedang' },
  { value: 0.8, label: 'Kencang' },
  { value: 1, label: 'Maks' },
];

export function RealtimeOrdersBoard({ initialOrders, staffRole }: RealtimeOrdersBoardProps) {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [filter, setFilter] = useState<'semua' | OrderStatus>('semua');
  const [bellEnabled, setBellEnabled] = useState(false);
  const [bellVolume, setBellVolume] = useState<BellVolumeLevel>(1);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(
    'default'
  );
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [connectionState, setConnectionState] = useState<'live' | 'polling' | 'error'>('polling');
  const [refreshing, setRefreshing] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const knownOrderIdsRef = useRef<Set<string>>(new Set(initialOrders.map((o) => o.id)));
  const bellEnabledRef = useRef(bellEnabled);
  const bellVolumeRef = useRef<number>(bellVolume);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const isAdmin = staffRole === 'admin';

  useEffect(() => {
    bellEnabledRef.current = bellEnabled;
  }, [bellEnabled]);

  useEffect(() => {
    bellVolumeRef.current = bellVolume;
  }, [bellVolume]);

  useEffect(() => {
    const saved = window.localStorage.getItem(BELL_STORAGE_KEY);
    const savedVol = Number(window.localStorage.getItem(BELL_VOLUME_STORAGE_KEY));
    const parsedVol: BellVolumeLevel =
      savedVol === 0.55 || savedVol === 0.8 || savedVol === 1 ? savedVol : 1;
    const perm = getNotificationPermissionState();

    const t = window.setTimeout(() => {
      if (saved === '1') setBellEnabled(true);
      setBellVolume(parsedVol);
      setNotifPermission(perm);
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  // Unlock browser AudioContext automatically on the first tap after reload when bell is already enabled.
  useEffect(() => {
    if (!bellEnabled) return;
    const unlock = () => unlockOrderAudio();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [bellEnabled]);

  const fetchOrders = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const res = await fetch('/api/admin/orders?status=semua', { cache: 'no-store' });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { orders: Order[] };
      const incoming = data.orders ?? [];

      const newestNew = incoming.find(
        (o) => o.status === 'baru' && !knownOrderIdsRef.current.has(o.id)
      );
      if (newestNew) {
        setHighlightedId(newestNew.id);
        const lokasi =
          newestNew.orderType === 'meja'
            ? formatTableLabel(newestNew.tableNumber)
            : 'Pesanan Bungkus';
        const itemCount = newestNew.items.reduce((sum, i) => sum + i.qty, 0);

        if (bellEnabledRef.current) {
          playOrderBell(bellVolumeRef.current);
          void showOrderSystemNotification({
            title: `Pesanan Baru: ${lokasi}`,
            body: `${newestNew.customerName} (${itemCount} item, ${formatRupiah(newestNew.totalIdr)})`,
            tag: `order-${newestNew.id}`,
            url: '/admin/pesanan',
          });
        }
        toast.success(
          newestNew.orderType === 'meja'
            ? `Pesanan baru dari ${lokasi} (${newestNew.customerName})!`
            : `Pesanan Bungkus baru (${newestNew.customerName})!`
        );
      }

      knownOrderIdsRef.current = new Set(incoming.map((o) => o.id));
      setOrders(incoming);
      setConnectionState((prev) => (prev === 'live' ? 'live' : 'polling'));
    } catch {
      setConnectionState('error');
      if (manual) toast.error('Gagal memuat daftar pesanan.');
    } finally {
      if (manual) setRefreshing(false);
    }
  }, []);

  // Subscribe to Supabase Realtime when configured, plus lightweight 4s fallback polling
  useEffect(() => {
    const supabase = getBrowserSupabaseClient();
    let channel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;

    if (supabase) {
      channel = supabase
        .channel('warung-orders-realtime')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'orders' },
          () => {
            void fetchOrders(false);
          }
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') setConnectionState('live');
        });
    }

    const poll = window.setInterval(() => {
      void fetchOrders(false);
    }, 4000);

    return () => {
      window.clearInterval(poll);
      if (supabase && channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, [fetchOrders]);

  useEffect(() => {
    return () => {
      wakeLockRef.current?.release().catch(() => undefined);
    };
  }, []);

  async function handleToggleBell() {
    const next = !bellEnabled;
    setBellEnabled(next);
    window.localStorage.setItem(BELL_STORAGE_KEY, next ? '1' : '0');

    if (next) {
      playOrderBell(bellVolume);
      const perm = await requestOrderNotificationPermission();
      setNotifPermission(perm);

      if (perm === 'granted') {
        void showOrderSystemNotification({
          title: 'Bel Pesanan Dapur Aktif',
          body: 'Notifikasi HP ini mengikuti volume Nada Dering / Notifikasi HP.',
          tag: `bell-ready-${Date.now()}`,
          url: '/admin/pesanan',
        });
        toast.success('Bel dapur + Notifikasi HP aktif (mengikuti volume Nada Dering HP).');
      } else if (perm === 'denied') {
        toast.success(
          'Bel layar aktif. Izin Notifikasi HP ditolak, aktifkan di setelan situs browser agar ikut volume nada dering.'
        );
      } else {
        toast.success('Suara bel pesanan baru diaktifkan.');
      }
    } else {
      toast.success('Suara bel pesanan dimatikan.');
    }
  }

  async function handleEnableSystemNotif() {
    const perm = await requestOrderNotificationPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      await showOrderSystemNotification({
        title: 'Tes Notifikasi HP (Nada Dering)',
        body: 'Berhasil! Naikkan volume Notifikasi / Nada Dering HP untuk memperkeras suara ini.',
        tag: `notif-test-${Date.now()}`,
        url: '/admin/pesanan',
      });
      toast.success('Notifikasi HP aktif dan mengikuti volume Nada Dering / Notifikasi.');
    } else if (perm === 'denied') {
      toast.error(
        'Izin notifikasi diblokir. Buka ikon gembok di bilah alamat Chrome > Izin > Notifikasi > Izinkan.'
      );
    } else {
      toast.error('Browser ini tidak mendukung notifikasi sistem HP.');
    }
  }

  function handleSelectBellVolume(nextVol: BellVolumeLevel) {
    const clamped = clampBellVolume(nextVol) as BellVolumeLevel;
    setBellVolume(clamped);
    window.localStorage.setItem(BELL_VOLUME_STORAGE_KEY, String(clamped));
    playOrderBell(clamped);
  }

  async function handleTestBell() {
    playOrderBell(bellVolume);
    if (notifPermission === 'granted') {
      await showOrderSystemNotification({
        title: 'Tes Pesanan Masuk: Lesehan 01',
        body: 'Suara notifikasi ini mengikuti volume Nada Dering / Notifikasi HP.',
        tag: `bell-test-${Date.now()}`,
        url: '/admin/pesanan',
      });
    }
  }

  async function handleToggleWakeLock() {
    if (wakeLockActive) {
      await wakeLockRef.current?.release().catch(() => undefined);
      wakeLockRef.current = null;
      setWakeLockActive(false);
      toast.success('Pengunci layar dimatikan.');
      return;
    }
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    if (!nav.wakeLock) {
      toast.error('Browser ini belum mendukung kunci layar tetap menyala.');
      return;
    }
    try {
      wakeLockRef.current = await nav.wakeLock.request('screen');
      setWakeLockActive(true);
      toast.success('Layar HP dijaga tetap menyala selama halaman ini dibuka.');
    } catch {
      toast.error('Tidak dapat mengaktifkan pengunci layar.');
    }
  }

  async function handleStatusChange(order: Order, nextStatus: OrderStatus, awardPoints = false) {
    setBusyOrderId(order.id);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, awardPoints }),
      });
      const data = (await res.json()) as {
        order?: Order;
        earnedPoints?: number;
        error?: string;
      };
      if (!res.ok || !data.order) {
        toast.error(data.error ?? 'Gagal memperbarui status pesanan.');
        return;
      }

      setOrders((prev) => prev.map((o) => (o.id === order.id ? data.order! : o)));
      if (data.earnedPoints && data.earnedPoints > 0) {
        toast.success(`Pesanan Lunas & +${data.earnedPoints} Poin otomatis masuk ke member!`);
      } else {
        toast.success(`Status pesanan ${order.orderCode} diubah ke ${nextStatus}.`);
      }
    } catch {
      toast.error('Koneksi gagal saat mengubah status.');
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handleCopyOrder(order: Order) {
    const label =
      order.orderType === 'meja' ? formatTableLabel(order.tableNumber) : 'Bungkus';
    const text = [
      `${label} (${order.orderCode}) - ${order.customerName}`,
      ...order.items.map(
        (i) => `- ${i.qty}x ${i.menuNameSnapshot}${i.variantLabel ? ` (${i.variantLabel})` : ''}`
      ),
      order.notes ? `Catatan: ${order.notes}` : '',
      `Total: ${formatRupiah(order.totalIdr)} (${order.paymentMethod.toUpperCase()})`,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Detail pesanan disalin.');
    } catch {
      toast.error('Gagal menyalin teks.');
    }
  }

  const filteredOrders = useMemo(
    () => orders.filter((o) => filter === 'semua' || o.status === filter),
    [orders, filter]
  );

  const countByStatus = useMemo(() => {
    const counts: Record<string, number> = { semua: orders.length };
    for (const o of orders) {
      counts[o.status] = (counts[o.status] ?? 0) + 1;
    }
    return counts;
  }, [orders]);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold text-ink sm:text-[28px]">
              Monitor Pesanan Masuk
            </h1>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold',
                connectionState === 'error'
                  ? 'bg-[#FEF2F2] text-error'
                  : 'bg-success-tint text-success'
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'h-2 w-2 rounded-full',
                  connectionState === 'error' ? 'bg-error' : 'bg-success'
                )}
              />
              {connectionState === 'live'
                ? 'Realtime Aktif'
                : connectionState === 'error'
                  ? 'Koneksi Terputus'
                  : 'Sinkron Otomatis'}
            </span>
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            {isAdmin
              ? 'Pesanan dari QR meja & bungkus muncul otomatis. Konfirmasi Lunas akan langsung mencatat poin member.'
              : 'Mode Dapur (HP Ibu): tekan Mulai Masak lalu Siap Antar saat pesanan selesai digoreng.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleToggleBell()}
            aria-pressed={bellEnabled}
            className={cn(
              'inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors sm:text-sm',
              bellEnabled
                ? 'bg-success text-white'
                : 'bg-accent text-white hover:bg-accent-hover'
            )}
          >
            {bellEnabled ? (
              <Bell className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <BellOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>{bellEnabled ? 'Suara Bel Aktif' : 'Aktifkan Suara Bel Pesanan'}</span>
          </button>

          {bellEnabled ? (
            <button
              type="button"
              onClick={() => void handleTestBell()}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-warm"
            >
              <Volume2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Tes Bel</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => void handleToggleWakeLock()}
            aria-pressed={wakeLockActive}
            className={cn(
              'inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors',
              wakeLockActive
                ? 'border-gold bg-gold-tint text-gold-ink'
                : 'border-border bg-surface text-ink hover:bg-surface-warm'
            )}
          >
            <Sun className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{wakeLockActive ? 'Layar Tetap Nyala' : 'Cegah Layar Mati'}</span>
          </button>

          <button
            type="button"
            onClick={() => void fetchOrders(true)}
            disabled={refreshing}
            aria-label="Muat ulang daftar pesanan"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-warm"
          >
            <RefreshCw
              className={cn('h-4 w-4', refreshing && 'animate-spin')}
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {bellEnabled ? (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-border bg-surface px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-ink">Jalur Nada Dering / Notifikasi HP:</span>
              {notifPermission === 'granted' ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-success-tint px-2.5 py-0.5 text-xs font-bold text-success">
                  <BellRing className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  <span>Aktif (ikut volume Notifikasi HP)</span>
                </span>
              ) : notifPermission === 'default' ? (
                <button
                  type="button"
                  onClick={() => void handleEnableSystemNotif()}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-white hover:bg-accent-hover"
                >
                  <BellRing className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  <span>Izinkan Notifikasi HP</span>
                </button>
              ) : notifPermission === 'denied' ? (
                <span className="rounded-full bg-gold-tint px-2.5 py-0.5 text-xs font-bold text-gold-ink">
                  Diblokir di browser (buka Setelan Situs &gt; Notifikasi)
                </span>
              ) : (
                <span className="text-xs font-semibold text-ink-muted">
                  Browser memakai suara bel layar saja
                </span>
              )}
            </div>
            <p className="text-xs text-ink-muted">
              Notifikasi HP memakai volume Nada Dering / Notifikasi HP. Bel tambahan di layar memakai
              volume Media HP.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Kekuatan suara bel dapur">
            <span className="mr-1 text-xs font-bold text-ink-muted">Kekuatan Bel:</span>
            {BELL_VOLUME_PRESETS.map((preset) => {
              const active = bellVolume === preset.value;
              return (
                <button
                  key={preset.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectBellVolume(preset.value)}
                  className={cn(
                    'min-h-11 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors',
                    active
                      ? 'bg-charcoal text-white'
                      : 'border border-border bg-bg text-ink hover:bg-surface-warm'
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {connectionState === 'error' ? (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold/50 bg-gold-tint px-4 py-3 text-xs font-semibold text-gold-ink"
        >
          <span>Koneksi terputus, mencoba menyambung ulang ke dapur...</span>
          <button
            type="button"
            onClick={() => void fetchOrders(true)}
            className="min-h-9 rounded-lg bg-charcoal px-3 py-1 text-white"
          >
            Refresh Manual
          </button>
        </div>
      ) : null}

      <div
        role="tablist"
        aria-label="Filter status pesanan"
        className="no-scrollbar mt-5 flex items-center gap-2 overflow-x-auto pb-1"
      >
        {FILTER_TABS.map((tab) => {
          const active = filter === tab.id;
          const count = countByStatus[tab.id] ?? 0;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
              className={cn(
                'relative tabular-nums min-h-11 shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                active
                  ? 'text-white'
                  : 'border border-border bg-surface text-ink hover:bg-surface-warm'
              )}
            >
              {active ? (
                <motion.span
                  layoutId="orders-filter-tab-pill"
                  transition={SPRING_SNAPPY}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-accent"
                />
              ) : null}
              <span className="relative z-10">
                {tab.label} ({count})
              </span>
            </button>
          );
        })}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-border bg-surface p-10 text-center">
          <p className="font-display text-lg font-bold text-ink">
            Belum ada pesanan pada status ini
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Pesanan yang dikirim pelanggan lewat scan QR meja akan langsung muncul di layar ini.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <AnimatePresence initial={false}>
            {filteredOrders.map((order) => {
              const busy = busyOrderId === order.id;
              const leftBorder =
                order.status === 'baru'
                  ? 'border-l-accent'
                  : order.status === 'dimasak'
                    ? 'border-l-gold'
                    : 'border-l-success';

              const statusBadge =
                order.status === 'baru'
                  ? { text: 'Baru Masuk', cls: 'bg-accent text-white' }
                  : order.status === 'dimasak'
                    ? { text: 'Sedang Dimasak', cls: 'bg-gold-tint text-gold-ink' }
                    : order.status === 'diantar'
                      ? { text: 'Siap Antar', cls: 'bg-success-tint text-success' }
                      : order.status === 'lunas'
                        ? { text: 'Lunas & Selesai', cls: 'bg-success text-white' }
                        : { text: 'Dibatalkan', cls: 'bg-surface-warm text-ink-muted' };

              return (
                <motion.article
                  key={order.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.24, ease: WARM_EASE }}
                  className={cn(
                    'rounded-2xl border border-border border-l-4 bg-surface p-5',
                    leftBorder,
                    highlightedId === order.id && 'animate-order-highlight'
                  )}
                >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-extrabold text-ink">
                        {order.orderType === 'meja'
                          ? formatTableLabel(order.tableNumber)
                          : 'Bungkus'}
                      </h2>
                      <span className="font-mono text-xs font-bold text-ink-muted">
                        {order.orderCode}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm font-semibold text-ink">
                      {order.customerName}{' '}
                      <span className="font-normal text-ink-muted">
                        · {formatTimeWIB(order.createdAt)}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={cn(
                        'rounded-full px-3 py-1 text-xs font-bold',
                        statusBadge.cls
                      )}
                    >
                      {statusBadge.text}
                    </span>
                    <span className="text-xs font-semibold text-ink-muted">
                      {order.paymentMethod === 'qris' ? 'QRIS Warung' : 'Tunai di Kasir'}
                    </span>
                  </div>
                </div>

                <ul className="mt-4 space-y-2 border-y border-border py-3.5 text-sm">
                  {order.items.map((it) => (
                    <li key={it.id} className="flex items-start justify-between gap-2">
                      <div>
                        <span className="tabular-nums font-bold text-accent">{it.qty}x</span>{' '}
                        <span className="font-semibold text-ink">{it.menuNameSnapshot}</span>
                        {it.variantLabel ? (
                          <span className="ml-1.5 rounded bg-surface-warm px-1.5 py-0.5 text-xs font-semibold text-ink">
                            {it.variantLabel}
                          </span>
                        ) : null}
                      </div>
                      <span className="tabular-nums shrink-0 text-xs font-semibold text-ink-muted">
                        {formatRupiah(it.subtotalIdr)}
                      </span>
                    </li>
                  ))}
                </ul>

                {order.notes ? (
                  <p className="mt-3 rounded-xl bg-gold-tint px-3 py-2 text-xs font-semibold text-gold-ink">
                    Catatan: {order.notes}
                  </p>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="tabular-nums font-display text-lg font-extrabold text-ink">
                      {formatRupiah(order.totalIdr)}
                    </p>
                    {order.memberId ? (
                      <p className="text-xs font-semibold text-success">
                        {order.pointsAwarded ? 'Poin member sudah tercatat' : 'Terhubung ke akun member'}
                      </p>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopyOrder(order)}
                    className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-border bg-bg px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-warm"
                  >
                    <ClipboardCopy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>Salin</span>
                  </button>
                </div>

                {order.status !== 'lunas' && order.status !== 'dibatalkan' ? (
                  <div className="mt-4 space-y-2.5">
                    {/* Single big progressive stage button to eliminate fat-finger mistakes in busy kitchen */}
                    {order.status === 'baru' ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleStatusChange(order, 'dimasak')}
                        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gold px-4 py-3 text-base font-extrabold text-charcoal transition-opacity hover:opacity-90 disabled:opacity-55"
                      >
                        <Flame className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                        <span>{busy ? 'Memperbarui...' : 'Mulai Masak'}</span>
                      </button>
                    ) : null}

                    {order.status === 'dimasak' ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleStatusChange(order, 'diantar')}
                        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-charcoal px-4 py-3 text-base font-extrabold text-white transition-opacity hover:opacity-90 disabled:opacity-55"
                      >
                        <Truck className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                        <span>{busy ? 'Memperbarui...' : 'Selesai Masak · Siap Antar'}</span>
                      </button>
                    ) : null}

                    {order.status === 'diantar' && isAdmin ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleStatusChange(order, 'lunas', Boolean(order.memberId))
                        }
                        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-success px-4 py-3 text-base font-extrabold text-white transition-all hover:opacity-90 active:scale-[0.985] disabled:opacity-55"
                      >
                        <CheckCircle2 className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                        <span>
                          {busy
                            ? 'Memproses...'
                            : order.memberId && !order.pointsAwarded
                              ? 'Konfirmasi Lunas & Catat Poin'
                              : 'Konfirmasi Lunas'}
                        </span>
                      </button>
                    ) : null}

                    {order.status === 'diantar' && !isAdmin ? (
                      <div className="rounded-xl bg-success-tint px-3.5 py-2.5 text-center text-xs font-bold text-success">
                        Sudah Siap Antar · Menunggu Pelunasan di Kasir
                      </div>
                    ) : null}

                    {isAdmin ? (
                      <div className="flex justify-end pt-0.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (
                              window.confirm(
                                `Batalkan pesanan ${order.orderCode} atas nama ${order.customerName}?`
                              )
                            ) {
                              void handleStatusChange(order, 'dibatalkan');
                            }
                          }}
                          className="min-h-10 rounded-lg px-2.5 text-xs font-semibold text-ink-muted underline-offset-4 hover:text-error hover:underline disabled:opacity-55"
                        >
                          Batalkan pesanan ini
                        </button>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </motion.article>
            );
          })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
