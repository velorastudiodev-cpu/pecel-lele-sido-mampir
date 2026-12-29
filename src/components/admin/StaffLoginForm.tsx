'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Info, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/ui/BrandLogo';

interface StaffLoginFormProps {
  isLocalPreview: boolean;
}

export function StaffLoginForm({ isLocalPreview }: StaffLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function submitLogin(emailVal: string, passVal: string) {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailVal, password: passVal }),
      });
      const data = (await res.json()) as {
        staff?: { fullName: string; role: 'admin' | 'dapur' };
        error?: string;
      };

      if (!res.ok || !data.staff) {
        setErrorMsg(data.error ?? 'Email atau password salah.');
        setSubmitting(false);
        return;
      }

      toast.success(`Berhasil masuk sebagai ${data.staff.fullName}.`);
      router.push(data.staff.role === 'dapur' ? '/admin/pesanan' : '/admin');
      router.refresh();
    } catch {
      setErrorMsg('Gagal menghubungi server. Coba lagi sebentar.');
      setSubmitting(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submitLogin(email, password);
  }

  const publicSiteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://pecel-lele-sido-mampir.vercel.app';

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <a
        href={publicSiteUrl}
        className="mb-6 inline-flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-ink-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        <span>Buka Web Pelanggan</span>
      </a>

      <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
        <BrandLogo compact href="/admin/login" />

        <h1 className="mt-6 font-display text-2xl font-extrabold text-ink">
          Portal Khusus Staf Warung
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Hanya untuk 2 perangkat terdaftar: Developer (Admin) dan HP Ibu (Dapur).
        </p>

        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-border bg-bg px-3.5 py-3 text-xs leading-relaxed text-ink-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" strokeWidth={2} aria-hidden="true" />
          <span>
            Login pertama di perangkat baru otomatis mengunci slot perangkat tersebut (maksimal 2
            perangkat aktif). Perangkat ke-3 akan ditolak otomatis.
          </span>
        </div>

        {isLocalPreview ? (
          <div className="mt-5 rounded-2xl border border-border bg-surface-warm/70 p-4 text-xs leading-relaxed text-ink-muted">
            <p className="flex items-center gap-1.5 font-bold text-ink">
              <Info className="h-4 w-4 shrink-0 text-gold-ink" strokeWidth={1.75} aria-hidden="true" />
              <span>Mode Uji Operasional</span>
            </p>
            <p className="mt-1">
              Pilih salah satu peran di bawah untuk langsung mencoba layar Kasir Mas Koko atau layar
              Dapur Ibu.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitLogin('admin@sidomampir.local', 'admin123')}
                className="min-h-11 rounded-xl bg-charcoal px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                Masuk Kasir (Admin)
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitLogin('dapur@sidomampir.local', 'dapur123')}
                className="min-h-11 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-bg"
              >
                Masuk Dapur (Ibu)
              </button>
            </div>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="staff-email" className="block text-sm font-semibold text-ink">
              Email Staf
            </label>
            <div className="relative mt-1.5">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id="staff-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@warung.id"
                className="min-h-12 w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
              />
            </div>
          </div>

          <div>
            <label htmlFor="staff-password" className="block text-sm font-semibold text-ink">
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id="staff-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password staf"
                className="min-h-12 w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
              />
            </div>
          </div>

          {errorMsg ? (
            <div
              role="alert"
              className="rounded-xl border border-error/30 bg-[#FEF2F2] px-3.5 py-2.5 text-sm font-medium text-error"
            >
              {errorMsg}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-65"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Memeriksa Akun...</span>
              </>
            ) : (
              <span>Masuk ke Panel Staf</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
