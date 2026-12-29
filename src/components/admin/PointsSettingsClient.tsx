'use client';

import { useState, type FormEvent } from 'react';
import { Loader2, Plus, RotateCcw, Save, ShieldCheck, Smartphone, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatRupiah, formatWIB } from '@/lib/format';
import type { StaffDeviceSlot } from '@/lib/staff-auth';
import type { RewardItem, StoreSettings } from '@/lib/types';

interface PointsSettingsClientProps {
  initialSettings: StoreSettings;
  initialRewards: RewardItem[];
  initialDeviceSlots: StaffDeviceSlot[];
}

export function PointsSettingsClient({
  initialSettings,
  initialRewards,
  initialDeviceSlots,
}: PointsSettingsClientProps) {
  const [settings, setSettings] = useState(initialSettings);
  const [rewards, setRewards] = useState(initialRewards);
  const [deviceSlots, setDeviceSlots] = useState<StaffDeviceSlot[]>(initialDeviceSlots);
  const [resettingStaffId, setResettingStaffId] = useState<string | null>(null);
  const [savingRules, setSavingRules] = useState(false);

  const [rwTitle, setRwTitle] = useState('');
  const [rwCost, setRwCost] = useState('25');
  const [rwValue, setRwValue] = useState('10000');
  const [rwDesc, setRwDesc] = useState('');
  const [savingReward, setSavingReward] = useState(false);

  async function handleResetDevice(slot: StaffDeviceSlot) {
    if (
      !window.confirm(
        `Reset kunci perangkat untuk ${slot.fullName} (${slot.email})? Perangkat lama akan langsung keluar dan slot terbuka untuk perangkat baru.`
      )
    ) {
      return;
    }
    setResettingStaffId(slot.staffId);
    try {
      const res = await fetch('/api/admin/devices', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ staffId: slot.staffId }),
      });
      const data = (await res.json()) as { devices?: StaffDeviceSlot[]; error?: string };
      if (!res.ok || !data.devices) {
        toast.error(data.error ?? 'Gagal mereset slot perangkat.');
        return;
      }
      setDeviceSlots(data.devices);
      toast.success(`Slot perangkat ${slot.fullName} berhasil direset.`);
    } catch {
      toast.error('Koneksi bermasalah saat mereset perangkat.');
    } finally {
      setResettingStaffId(null);
    }
  }

  async function handleSaveRules(e: FormEvent) {
    e.preventDefault();
    setSavingRules(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pointUnitIdr: settings.pointUnitIdr,
          qrisBonusEnabled: settings.qrisBonusEnabled,
          qrisBonusPoints: settings.qrisBonusPoints,
          qrisBonusMinIdr: settings.qrisBonusMinIdr,
          whatsappNumber: settings.whatsappNumber || null,
          totalTables: settings.totalTables,
        }),
      });
      const data = (await res.json()) as { settings?: StoreSettings; error?: string };
      if (!res.ok || !data.settings) {
        toast.error(data.error ?? 'Gagal menyimpan aturan poin.');
        return;
      }
      setSettings(data.settings);
      toast.success('Aturan poin dan profil warung tersimpan.');
    } catch {
      toast.error('Koneksi gagal saat menyimpan aturan.');
    } finally {
      setSavingRules(false);
    }
  }

  async function handleCreateReward(e: FormEvent) {
    e.preventDefault();
    if (rwTitle.trim().length < 2) {
      toast.error('Masukkan nama menu hadiah.');
      return;
    }
    setSavingReward(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rewardAction: {
            type: 'create',
            title: rwTitle.trim(),
            description: rwDesc.trim(),
            pointsCost: Number(rwCost) || 10,
            approxValueIdr: Number(rwValue) || 0,
            isActive: true,
          },
        }),
      });
      const data = (await res.json()) as { rewards?: RewardItem[]; error?: string };
      if (!res.ok || !data.rewards) {
        toast.error(data.error ?? 'Gagal menambah hadiah.');
        return;
      }
      setRewards(data.rewards);
      setRwTitle('');
      setRwDesc('');
      toast.success('Menu hadiah baru ditambahkan.');
    } catch {
      toast.error('Gagal menambah hadiah.');
    } finally {
      setSavingReward(false);
    }
  }

  async function handleToggleReward(reward: RewardItem) {
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rewardAction: {
            type: 'update',
            id: reward.id,
            isActive: !reward.isActive,
          },
        }),
      });
      const data = (await res.json()) as { rewards?: RewardItem[] };
      if (res.ok && data.rewards) {
        setRewards(data.rewards);
        toast.success(
          !reward.isActive ? `${reward.title} diaktifkan.` : `${reward.title} dinonaktifkan.`
        );
      }
    } catch {
      toast.error('Gagal mengubah status hadiah.');
    }
  }

  async function handleDeleteReward(reward: RewardItem) {
    if (!window.confirm(`Hapus hadiah "${reward.title}"?`)) return;
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rewardAction: { type: 'delete', id: reward.id },
        }),
      });
      const data = (await res.json()) as { rewards?: RewardItem[] };
      if (res.ok && data.rewards) {
        setRewards(data.rewards);
        toast.success('Hadiah dihapus.');
      }
    } catch {
      toast.error('Gagal menghapus hadiah.');
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="border-b border-border pb-4">
        <h1 className="font-display text-2xl font-extrabold text-ink sm:text-[28px]">
          Aturan Poin &amp; Katalog Hadiah
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Sesuaikan rasio belanja per poin, bonus pembayaran QRIS, nomor WhatsApp warung, dan daftar
          menu hadiah penukaran tatap muka.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-3xl border border-border bg-surface p-5 sm:p-6 lg:col-span-6">
          <h2 className="font-display text-lg font-bold text-ink">Rasio Poin &amp; Warung</h2>
          <form onSubmit={(e) => void handleSaveRules(e)} className="mt-4 space-y-4">
            <div>
              <label htmlFor="set-unit" className="block text-xs font-bold text-ink">
                Nominal Belanja per 1 Poin (Rp)
              </label>
              <input
                id="set-unit"
                type="number"
                min={1000}
                step={500}
                value={settings.pointUnitIdr}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, pointUnitIdr: Number(e.target.value) || 5000 }))
                }
                className="tabular-nums mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm font-bold text-ink focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
              />
            </div>

            <div className="rounded-2xl border border-border bg-bg p-4">
              <label className="flex min-h-10 items-center gap-2.5 text-sm font-bold text-ink">
                <input
                  type="checkbox"
                  checked={settings.qrisBonusEnabled}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, qrisBonusEnabled: e.target.checked }))
                  }
                  className="h-4 w-4 accent-success"
                />
                <span>Aktifkan Bonus Poin Pembayaran QRIS Warung</span>
              </label>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="set-qris-pts" className="block text-xs font-semibold text-ink-muted">
                    Tambahan Poin QRIS
                  </label>
                  <input
                    id="set-qris-pts"
                    type="number"
                    min={0}
                    max={20}
                    value={settings.qrisBonusPoints}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, qrisBonusPoints: Number(e.target.value) || 0 }))
                    }
                    className="tabular-nums mt-1 min-h-11 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm font-bold text-ink"
                  />
                </div>
                <div>
                  <label htmlFor="set-qris-min" className="block text-xs font-semibold text-ink-muted">
                    Min. Belanja QRIS (Rp)
                  </label>
                  <input
                    id="set-qris-min"
                    type="number"
                    min={0}
                    step={1000}
                    value={settings.qrisBonusMinIdr}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, qrisBonusMinIdr: Number(e.target.value) || 0 }))
                    }
                    className="tabular-nums mt-1 min-h-11 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm font-bold text-ink"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="set-wa" className="block text-xs font-bold text-ink">
                  Nomor WhatsApp Warung
                </label>
                <input
                  id="set-wa"
                  type="tel"
                  value={settings.whatsappNumber ?? ''}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, whatsappNumber: e.target.value }))
                  }
                  placeholder="62812xxxxxxxx"
                  className="mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-ink focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
                />
              </div>

              <div>
                <label htmlFor="set-tables" className="block text-xs font-bold text-ink">
                  Jumlah Meja (QR Meja)
                </label>
                <input
                  id="set-tables"
                  type="number"
                  min={1}
                  max={100}
                  value={settings.totalTables}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, totalTables: Number(e.target.value) || 20 }))
                  }
                  className="tabular-nums mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm font-bold text-ink"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingRules}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-success px-5 py-2.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-60"
            >
              {savingRules ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>Simpan Aturan Poin</span>
            </button>
          </form>
        </section>

        <section className="rounded-3xl border border-border bg-surface p-5 sm:p-6 lg:col-span-6">
          <h2 className="font-display text-lg font-bold text-ink">Tambah Menu Hadiah Baru</h2>
          <form onSubmit={(e) => void handleCreateReward(e)} className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="rw-title" className="block text-xs font-bold text-ink">
                Nama Menu Hadiah
              </label>
              <input
                id="rw-title"
                type="text"
                required
                value={rwTitle}
                onChange={(e) => setRwTitle(e.target.value)}
                placeholder="Contoh: Gratis Kol Goreng + Es Teh"
                className="mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-ink focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="rw-cost" className="block text-xs font-bold text-ink">
                  Biaya Poin
                </label>
                <input
                  id="rw-cost"
                  type="number"
                  min={1}
                  required
                  value={rwCost}
                  onChange={(e) => setRwCost(e.target.value)}
                  className="tabular-nums mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm font-bold text-ink"
                />
              </div>
              <div>
                <label htmlFor="rw-val" className="block text-xs font-bold text-ink">
                  Nilai Menu (Rp)
                </label>
                <input
                  id="rw-val"
                  type="number"
                  min={0}
                  step={500}
                  value={rwValue}
                  onChange={(e) => setRwValue(e.target.value)}
                  className="tabular-nums mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm font-bold text-ink"
                />
              </div>
            </div>

            <div>
              <label htmlFor="rw-desc" className="block text-xs font-bold text-ink">
                Keterangan Singkat
              </label>
              <input
                id="rw-desc"
                type="text"
                value={rwDesc}
                onChange={(e) => setRwDesc(e.target.value)}
                placeholder="Ditukar tatap muka langsung di kasir."
                className="mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-ink focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
              />
            </div>

            <button
              type="submit"
              disabled={savingReward}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-white hover:bg-accent-hover disabled:opacity-60"
            >
              {savingReward ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              )}
              <span>Tambah ke Katalog Hadiah</span>
            </button>
          </form>
        </section>
      </div>

      <section className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-ink">
          Daftar Menu Hadiah ({rewards.length})
        </h2>
        <div className="mt-4 divide-y divide-border">
          {rewards.map((r) => (
            <div
              key={r.id}
              className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="tabular-nums rounded-full bg-gold-tint px-2.5 py-0.5 text-xs font-bold text-gold-ink">
                    {r.pointsCost} Poin
                  </span>
                  <p className="font-display text-base font-bold text-ink">{r.title}</p>
                </div>
                <p className="tabular-nums mt-0.5 text-xs text-ink-muted">
                  Senilai {formatRupiah(r.approxValueIdr)} · {r.description}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleToggleReward(r)}
                  className={
                    r.isActive
                      ? 'min-h-10 rounded-xl bg-success-tint px-3 py-1.5 text-xs font-bold text-success'
                      : 'min-h-10 rounded-xl bg-surface-warm px-3 py-1.5 text-xs font-semibold text-ink-muted'
                  }
                >
                  {r.isActive ? 'Aktif' : 'Nonaktif'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteReward(r)}
                  aria-label={`Hapus hadiah ${r.title}`}
                  className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-border bg-bg px-3 py-1.5 text-xs font-semibold text-error hover:bg-[#FEF2F2]"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section
        aria-label="Keamanan dua perangkat staf"
        className="rounded-3xl border border-border bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
              <ShieldCheck className="h-5 w-5 text-success" strokeWidth={2} aria-hidden="true" />
              <span>Keamanan Portal Staf (Maks. 2 Perangkat)</span>
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Hanya 2 akun resmi (Developer &amp; HP Ibu) dengan masing-masing 1 perangkat terkunci.
              Gunakan tombol Reset jika ganti HP atau browser.
            </p>
          </div>
          <span className="tabular-nums rounded-full bg-surface-warm px-3 py-1 text-xs font-bold text-ink">
            {deviceSlots.filter((d) => d.isBound).length} / 2 Perangkat Terdaftar
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {deviceSlots.map((slot) => (
            <div
              key={slot.staffId}
              className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-bg p-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-sm font-bold text-ink">{slot.fullName}</span>
                  <span
                    className={
                      slot.isBound
                        ? 'rounded-full bg-success-tint px-2 py-0.5 text-[11px] font-bold text-success'
                        : 'rounded-full bg-gold-tint px-2 py-0.5 text-[11px] font-bold text-gold-ink'
                    }
                  >
                    {slot.isBound ? 'Terkunci 1 Device' : 'Slot Kosong (Siap Login)'}
                  </span>
                </div>
                <p className="mt-0.5 truncate font-mono text-xs text-ink-muted">{slot.email}</p>
                {slot.isBound ? (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-ink">
                    <Smartphone className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
                    <span>
                      {slot.deviceLabel || 'Perangkat Terdaftar'}
                      {slot.boundAt ? ` · ${formatWIB(slot.boundAt)}` : ''}
                    </span>
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-ink-muted">
                    Belum ada perangkat terdaftar. Login pertama akan mengunci perangkat otomatis.
                  </p>
                )}
              </div>

              {slot.isBound ? (
                <button
                  type="button"
                  disabled={resettingStaffId === slot.staffId}
                  onClick={() => void handleResetDevice(slot)}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-error hover:bg-[#FEF2F2] disabled:opacity-55"
                >
                  {resettingStaffId === slot.staffId ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  )}
                  <span>Reset</span>
                </button>
              ) : null}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
