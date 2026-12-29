'use client';

import { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, Settings2 } from 'lucide-react';
import { BrandEmblem } from '@/components/ui/BrandLogo';

interface QrMejaPrintClientProps {
  defaultSiteUrl: string;
  defaultTotalTables: number;
}

export function QrMejaPrintClient({
  defaultSiteUrl,
  defaultTotalTables,
}: QrMejaPrintClientProps) {
  const [siteUrl, setSiteUrl] = useState(defaultSiteUrl.replace(/\/$/, ''));
  const [tableCount, setTableCount] = useState(Math.max(1, Math.min(50, defaultTotalTables)));
  const [showDomainEditor, setShowDomainEditor] = useState(false);

  // Automatically pick up the active deployment domain (e.g. Vercel URL) instead of localhost
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const origin = window.location.origin.replace(/\/$/, '');
    if (origin && !origin.includes('localhost') && !origin.includes('127.0.0.1')) {
      const t = window.setTimeout(() => setSiteUrl(origin), 0);
      return () => window.clearTimeout(t);
    }
  }, []);

  const tables = useMemo(
    () => Array.from({ length: tableCount }, (_, i) => String(i + 1).padStart(2, '0')),
    [tableCount]
  );

  return (
    <div className="mx-auto max-w-6xl">
      <div className="no-print flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink sm:text-[28px]">
            Cetak Kartu QR Meja (Meja 01 - {String(tableCount).padStart(2, '0')})
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Cetak atau simpan sebagai PDF lalu laminating untuk ditempel di setiap meja makan.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-white hover:bg-accent-hover"
        >
          <Printer className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Cetak / Simpan PDF</span>
        </button>
      </div>

      <div className="no-print mt-5 rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:w-48">
            <label htmlFor="qr-table-count" className="block text-xs font-bold text-ink">
              Jumlah Meja Dicetak
            </label>
            <input
              id="qr-table-count"
              type="number"
              min={1}
              max={50}
              value={tableCount}
              onChange={(e) =>
                setTableCount(Math.max(1, Math.min(50, Number(e.target.value) || 20)))
              }
              className="tabular-nums mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm font-bold text-ink focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowDomainEditor((v) => !v)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-bg px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-warm"
          >
            <Settings2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{showDomainEditor ? 'Tutup Pengaturan Domain' : 'Ubah Alamat Domain QR'}</span>
          </button>
        </div>

        {showDomainEditor ? (
          <div className="mt-3 border-t border-border pt-3">
            <label htmlFor="qr-base-url" className="block text-xs font-bold text-ink">
              Alamat Website Warung (tujuan scan QR)
            </label>
            <input
              id="qr-base-url"
              type="url"
              value={siteUrl}
              onChange={(e) => setSiteUrl(e.target.value.replace(/\/$/, ''))}
              placeholder="https://sidomampir.vercel.app"
              className="mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-ink focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
            />
          </div>
        ) : null}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 print:gap-3">
        {tables.map((num) => {
          const targetUrl = `${siteUrl}/pesan?meja=${num}`;
          return (
            <article
              key={num}
              className="flex break-inside-avoid flex-col items-center rounded-3xl border-2 border-charcoal bg-white p-5 text-center"
            >
              <div className="flex items-center gap-2">
                <BrandEmblem className="h-7 w-7" />
                <div className="text-left leading-none">
                  <p className="font-display text-sm font-extrabold text-ink">Sido Mampir</p>
                  <p className="text-[9px] font-bold uppercase tracking-widest text-ink-muted">
                    PECEL LELE MAS KOKO
                  </p>
                </div>
              </div>

              <span className="mt-3 rounded-full bg-accent px-4 py-1 font-display text-lg font-extrabold text-white">
                MEJA {num}
              </span>

              <div className="mt-4 rounded-2xl border border-border bg-white p-3">
                <QRCodeSVG
                  value={targetUrl}
                  size={156}
                  level="M"
                  bgColor="#FFFFFF"
                  fgColor="#1F1814"
                  aria-label={`QR Code pemesanan Meja ${num}`}
                />
              </div>

              <p className="mt-3 font-display text-sm font-bold text-ink">
                Scan untuk Pesan dari Meja
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Pilih menu, bayar tunai / QRIS, kumpulkan poin hadiah
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
