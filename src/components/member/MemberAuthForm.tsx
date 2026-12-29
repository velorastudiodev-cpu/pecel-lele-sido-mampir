'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, QrCode, Smartphone, User } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { normalizePhoneID } from '@/lib/format';

export function MemberAuthForm() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFieldError(null);

    const normalized = normalizePhoneID(phone);
    if (!normalized) {
      setFieldError('Nomor HP belum lengkap. Masukkan nomor yang diawali 08 atau 628.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/member/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, fullName }),
      });
      const data = (await res.json()) as {
        member?: { fullName: string };
        isNew?: boolean;
        error?: string;
      };

      if (!res.ok) {
        setFieldError(data.error ?? 'Gagal membuka kartu member.');
        setSubmitting(false);
        return;
      }

      toast.success(
        data.isNew
          ? `Selamat datang, ${data.member?.fullName}! Kartu QR Member siap digunakan.`
          : `Halo lagi, ${data.member?.fullName}! Saldo poinmu sudah siap.`
      );
      router.push('/member');
      router.refresh();
    } catch {
      setFieldError('Koneksi sedang bermasalah. Coba kirim ulang sebentar lagi.');
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-md flex-col justify-center px-4 py-8">
      <Link
        href="/"
        className="mb-6 inline-flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-ink-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        <span>Kembali ke Beranda</span>
      </Link>

      <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
        <BrandLogo compact />

        <h1 className="mt-6 font-display text-2xl font-extrabold leading-tight text-ink sm:text-[28px]">
          Masuk atau Daftar Member Poin
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          Cukup masukkan Nomor HP dan Nama. Tanpa email, tanpa ribet password.
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="member-phone" className="block text-sm font-semibold text-ink">
              Nomor HP / WhatsApp
            </label>
            <div className="relative mt-1.5">
              <Smartphone
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id="member-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Contoh: 081234567890"
                className="min-h-12 w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-4 text-base text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
              />
            </div>
          </div>

          <div>
            <label htmlFor="member-name" className="block text-sm font-semibold text-ink">
              Nama Lengkap atau Panggilan
            </label>
            <div className="relative mt-1.5">
              <User
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id="member-name"
                name="fullName"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Kang Dedi"
                className="min-h-12 w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-4 text-base text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
              />
            </div>
            <p className="mt-1.5 text-xs text-ink-muted">
              Jika Nomor HP sudah pernah terdaftar, kolom nama boleh dikosongkan.
            </p>
          </div>

          {fieldError ? (
            <div
              role="alert"
              className="rounded-xl border border-error/30 bg-[#FEF2F2] px-3.5 py-2.5 text-sm font-medium text-error"
            >
              {fieldError}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-65"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Membuka Kartu...</span>
              </>
            ) : (
              <>
                <QrCode className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Buka Kartu Member Saya</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-6 rounded-2xl border border-border bg-surface-warm/70 p-4 text-xs leading-relaxed text-ink-muted">
          <p className="font-semibold text-ink">Aman tanpa password:</p>
          <p className="mt-1">
            Penukaran poin hanya bisa dilakukan secara tatap muka di warung setelah Admin Mas Koko
            memindai barcode klaim di HP kamu.
          </p>
        </div>
      </div>
    </div>
  );
}
