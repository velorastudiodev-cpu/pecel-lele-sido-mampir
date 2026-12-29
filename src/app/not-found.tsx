import Link from 'next/link';
import { BrandLogo } from '@/components/ui/BrandLogo';

export default function NotFound() {
  return (
    <main
      id="konten-utama"
      className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-12 text-center"
    >
      <BrandLogo className="mb-8" />
      <p className="text-sm font-semibold text-accent">Halaman 404</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-ink sm:text-4xl">
        Halaman Tidak Ditemukan
      </h1>
      <p className="mt-3 max-w-md text-base text-ink-muted">
        Tautan yang kamu buka mungkin sudah berpindah atau salah ketik. Kembali ke beranda untuk
        melihat daftar menu dan poin Mas Koko.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
        >
          Kembali ke Beranda
        </Link>
        <Link
          href="/pesan"
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-warm"
        >
          Buka Halaman Pesan
        </Link>
      </div>
    </main>
  );
}
