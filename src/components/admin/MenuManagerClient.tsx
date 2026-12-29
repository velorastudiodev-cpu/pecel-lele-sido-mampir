'use client';

import { useState, type FormEvent } from 'react';
import { Loader2, Pencil, Plus, QrCode, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { MenuImage } from '@/components/ui/MenuImage';
import { formatRupiah } from '@/lib/format';
import { MENU_CATEGORIES } from '@/lib/seed-data';
import type { MenuCategory, MenuItem, StoreSettings } from '@/lib/types';
import { cn } from '@/lib/utils';

interface MenuManagerClientProps {
  initialMenus: MenuItem[];
  initialSettings: StoreSettings;
}

const EDITABLE_CATEGORIES = MENU_CATEGORIES.filter((c) => c.id !== 'semua') as {
  id: MenuCategory;
  label: string;
}[];

export function MenuManagerClient({ initialMenus, initialSettings }: MenuManagerClientProps) {
  const [menus, setMenus] = useState<MenuItem[]>(initialMenus);
  const [qrisUrl, setQrisUrl] = useState<string | null>(initialSettings.qrisImageUrl);
  const [uploadingQris, setUploadingQris] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<MenuCategory>('paket-nasi');
  const [priceIdr, setPriceIdr] = useState('20000');
  const [description, setDescription] = useState('');
  const [badge, setBadge] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [uploadingMenuImg, setUploadingMenuImg] = useState(false);
  const [saving, setSaving] = useState(false);

  function resetForm() {
    setEditingId(null);
    setName('');
    setCategory('paket-nasi');
    setPriceIdr('20000');
    setDescription('');
    setBadge('');
    setImageUrl('');
    setIsAvailable(true);
  }

  function startEdit(menu: MenuItem) {
    setEditingId(menu.id);
    setName(menu.name);
    setCategory(menu.category);
    setPriceIdr(String(menu.priceIdr));
    setDescription(menu.description);
    setBadge(menu.badge ?? '');
    setImageUrl(menu.imageUrl ?? '');
    setIsAvailable(menu.isAvailable);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function uploadImageFile(file: File, kind: 'menu' | 'qris', slugHint: string) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('kind', kind);
    fd.append('slug', slugHint);
    const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      throw new Error(data.error ?? 'Gagal mengunggah gambar.');
    }
    return data.url;
  }

  async function handleQrisUpload(file: File | null) {
    if (!file) return;
    setUploadingQris(true);
    try {
      const url = await uploadImageFile(file, 'qris', 'qris-warung');
      const saveRes = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrisImageUrl: url }),
      });
      if (!saveRes.ok) throw new Error('Gagal menyimpan URL QRIS.');
      setQrisUrl(url);
      toast.success('Gambar QRIS Statis Warung berhasil diperbarui.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal unggah QRIS.');
    } finally {
      setUploadingQris(false);
    }
  }

  async function handleMenuPhotoUpload(file: File | null) {
    if (!file) return;
    setUploadingMenuImg(true);
    try {
      const url = await uploadImageFile(file, 'menu', name || 'menu-item');
      setImageUrl(url);
      toast.success('Foto menu terunggah. Klik Simpan Menu untuk menerapkan.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal unggah foto menu.');
    } finally {
      setUploadingMenuImg(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const numericPrice = Number(priceIdr.replace(/\D/g, ''));
    if (!name.trim() || numericPrice < 500) {
      toast.error('Isi nama menu dan harga minimal Rp 500.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/menus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingId ?? undefined,
          name: name.trim(),
          category,
          description: description.trim(),
          priceIdr: numericPrice,
          badge: badge.trim() || null,
          imageUrl: imageUrl.trim() || null,
          isAvailable,
          isFeatured: Boolean(badge.trim()),
        }),
      });
      const data = (await res.json()) as { menu?: MenuItem; error?: string };
      if (!res.ok || !data.menu) {
        toast.error(data.error ?? 'Gagal menyimpan menu.');
        return;
      }

      setMenus((prev) => {
        const exists = prev.some((m) => m.id === data.menu!.id);
        return exists
          ? prev.map((m) => (m.id === data.menu!.id ? data.menu! : m))
          : [...prev, data.menu!];
      });
      toast.success(editingId ? 'Menu berhasil diperbarui.' : 'Menu baru ditambahkan.');
      resetForm();
    } catch {
      toast.error('Koneksi gagal saat menyimpan menu.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleAvailable(menu: MenuItem) {
    const nextAvail = !menu.isAvailable;
    try {
      const res = await fetch('/api/admin/menus', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: menu.id,
          name: menu.name,
          category: menu.category,
          description: menu.description,
          priceIdr: menu.priceIdr,
          badge: menu.badge,
          imageUrl: menu.imageUrl,
          isAvailable: nextAvail,
          isFeatured: menu.isFeatured,
        }),
      });
      const data = (await res.json()) as { menu?: MenuItem; error?: string };
      if (!res.ok || !data.menu) {
        toast.error(data.error ?? 'Gagal mengubah stok menu.');
        return;
      }
      setMenus((prev) => prev.map((m) => (m.id === menu.id ? data.menu! : m)));
      toast.success(
        nextAvail ? `${menu.name} ditandai Tersedia.` : `${menu.name} ditandai Habis Sementara.`
      );
    } catch {
      toast.error('Gagal memperbarui status menu.');
    }
  }

  async function handleDelete(menu: MenuItem) {
    if (!window.confirm(`Hapus menu "${menu.name}" dari daftar warung?`)) return;
    try {
      const res = await fetch('/api/admin/menus', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: menu.id }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        toast.error(data.error ?? 'Gagal menghapus menu.');
        return;
      }
      setMenus((prev) => prev.filter((m) => m.id !== menu.id));
      toast.success(`Menu "${menu.name}" dihapus.`);
    } catch {
      toast.error('Gagal menghapus menu.');
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="border-b border-border pb-4">
        <h1 className="font-display text-2xl font-extrabold text-ink sm:text-[28px]">
          Kelola Menu, Foto Asli &amp; QRIS Warung
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Ubah harga, tandai menu habis, unggah foto makanan asli Mas Koko, atau pasang gambar QRIS
          statis warung.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form Add / Edit Menu */}
        <section className="rounded-3xl border border-border bg-surface p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-ink">
              {editingId ? 'Edit Menu Terpilih' : 'Tambah Menu Baru'}
            </h2>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="min-h-10 rounded-xl border border-border px-3 text-xs font-semibold text-ink hover:bg-surface-warm"
              >
                Batal Edit
              </button>
            ) : null}
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="menu-name" className="block text-xs font-bold text-ink">
                  Nama Menu
                </label>
                <input
                  id="menu-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Paket Pecel Lele + Nasi"
                  className="mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-ink focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
                />
              </div>

              <div>
                <label htmlFor="menu-category" className="block text-xs font-bold text-ink">
                  Kategori
                </label>
                <select
                  id="menu-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as MenuCategory)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm font-semibold text-ink focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
                >
                  {EDITABLE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="menu-price" className="block text-xs font-bold text-ink">
                  Harga (Rp)
                </label>
                <input
                  id="menu-price"
                  type="number"
                  min={500}
                  step={500}
                  required
                  value={priceIdr}
                  onChange={(e) => setPriceIdr(e.target.value)}
                  className="tabular-nums mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm font-bold text-ink focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
                />
              </div>

              <div>
                <label htmlFor="menu-badge" className="block text-xs font-bold text-ink">
                  Label Singkat (opsional)
                </label>
                <input
                  id="menu-badge"
                  type="text"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="Favorit / Spesial"
                  className="mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-ink focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
                />
              </div>
            </div>

            <div>
              <label htmlFor="menu-desc" className="block text-xs font-bold text-ink">
                Deskripsi Singkat
              </label>
              <textarea
                id="menu-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Sudah termasuk Sambal Terasi Uleg Dadakan & Lalapan segar."
                className="mt-1 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-ink focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-bg p-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-ink">Foto Makanan Asli</p>
                <p className="truncate text-xs text-ink-muted">
                  {imageUrl ? imageUrl : 'Belum ada foto diunggah (memakai slot lokal)'}
                </p>
              </div>
              <label className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-warm">
                {uploadingMenuImg ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                )}
                <span>{uploadingMenuImg ? 'Mengunggah...' : 'Unggah Foto'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => void handleMenuPhotoUpload(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="h-4 w-4 accent-success"
                />
                <span>Tersedia untuk dipesan</span>
              </label>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                )}
                <span>{editingId ? 'Simpan Perubahan' : 'Simpan Menu'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* QRIS Statis Warung Upload Card */}
        <section className="rounded-3xl border border-border bg-surface p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-tint text-success">
              <QrCode className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">Gambar QRIS Warung</h2>
              <p className="text-xs text-ink-muted">
                Muncul otomatis saat pelanggan pilih bayar QRIS di /pesan
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-border bg-bg p-5 text-center">
            {qrisUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrisUrl}
                  alt="Preview QRIS Statis Warung Mas Koko"
                  width={200}
                  height={200}
                  className="h-44 w-44 rounded-xl border border-border bg-white object-contain p-2"
                />
                <p className="mt-2 text-xs font-semibold text-success">QRIS aktif di layar pesan</p>
              </>
            ) : (
              <p className="py-6 text-xs leading-relaxed text-ink-muted">
                Belum ada gambar QRIS diunggah. Anda juga bisa menaruh file{' '}
                <code className="font-mono text-ink">public/images/qris-warung.png</code> atau
                unggah langsung lewat tombol di bawah.
              </p>
            )}

            <label className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-charcoal px-4 py-2 text-xs font-semibold text-white hover:opacity-90">
              {uploadingQris ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>{uploadingQris ? 'Mengunggah QRIS...' : 'Unggah Gambar QRIS Warung'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => void handleQrisUpload(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        </section>
      </div>

      {/* Menu inventory list */}
      <section className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-ink">
          Daftar Menu Aktif ({menus.length} item)
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {menus.map((menu) => (
            <article
              key={menu.id}
              className={cn(
                'flex flex-col gap-3 rounded-2xl border border-border bg-bg p-3.5 sm:flex-row sm:items-center',
                !menu.isAvailable && 'opacity-70'
              )}
            >
              <div className="w-full shrink-0 sm:w-32">
                <MenuImage
                  src={menu.imageUrl}
                  alt={menu.name}
                  category={menu.category}
                  className="rounded-xl"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-bold text-ink">{menu.name}</p>
                <p className="tabular-nums text-sm font-bold text-accent">
                  {formatRupiah(menu.priceIdr)}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleAvailable(menu)}
                    className={cn(
                      'min-h-10 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors',
                      menu.isAvailable
                        ? 'bg-success-tint text-success hover:bg-success hover:text-white'
                        : 'bg-[#FEF2F2] text-error hover:bg-error hover:text-white'
                    )}
                  >
                    {menu.isAvailable ? 'Tersedia' : 'Habis'}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(menu)}
                    aria-label={`Edit ${menu.name}`}
                    className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-warm"
                  >
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(menu)}
                    aria-label={`Hapus ${menu.name}`}
                    className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-error hover:bg-[#FEF2F2]"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
