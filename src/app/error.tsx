'use client';

import Link from 'next/link';
import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Terjadi kendala pada halaman:', error);
  }, [error]);

  return (
    <main
      id="konten-utama"
      className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-12 text-center"
    >
      <p className="text-sm font-semibold text-accent">Gangguan Sementara</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
        Halaman Belum Bisa Dimuat
      </h1>
      <p className="mt-3 max-w-md text-base text-ink-muted">
        Koneksi atau server sedang mengalami kendala sebentar. Tekan tombol di bawah untuk memuat
        ulang tanpa kehilangan data pesananmu.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
        >
          Coba Muat Ulang
        </button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-warm"
        >
          Ke Beranda
        </Link>
      </div>
    </main>
  );
}
