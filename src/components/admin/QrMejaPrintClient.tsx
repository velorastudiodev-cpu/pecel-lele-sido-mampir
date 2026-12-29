'use client';

import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Printer, Settings2 } from 'lucide-react';
import { toast } from 'sonner';
import { BrandEmblem } from '@/components/ui/BrandLogo';
import { WARUNG_TABLES, type WarungTable } from '@/lib/tables';
import { cn } from '@/lib/utils';

interface QrMejaPrintClientProps {
  defaultSiteUrl: string;
  defaultTotalTables: number;
}

export function QrMejaPrintClient({ defaultSiteUrl }: QrMejaPrintClientProps) {
  const [siteUrl, setSiteUrl] = useState(defaultSiteUrl.replace(/\/$/, ''));
  const [showDomainEditor, setShowDomainEditor] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const origin = window.location.origin.replace(/\/$/, '');
    if (origin && !origin.includes('localhost') && !origin.includes('127.0.0.1')) {
      const t = window.setTimeout(() => setSiteUrl(origin), 0);
      return () => window.clearTimeout(t);
    }
  }, []);

  const lesehanTables = WARUNG_TABLES.filter((t) => t.zone === 'lesehan');
  const kursiTables = WARUNG_TABLES.filter((t) => t.zone === 'kursi');

  async function handleCopyDirectLink(table: WarungTable) {
    const url = `${siteUrl}/pesan?meja=${table.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(table.code);
      toast.success(`Link langsung ${table.label} disalin.`);
      window.setTimeout(() => setCopiedCode((prev) => (prev === table.code ? null : prev)), 1800);
    } catch {
      toast.error('Gagal menyalin link.');
    }
  }

  function renderCard(table: WarungTable) {
    const targetUrl = `${siteUrl}/pesan?meja=${table.code}`;
    const isLesehan = table.zone === 'lesehan';

    return (
      <article
        key={table.code}
        className="flex break-inside-avoid flex-col overflow-hidden rounded-[22px] border-2 border-charcoal bg-[#FAF6EF] text-center"
      >
        {/* Espresso top band with emblem */}
        <div className="flex items-center justify-between bg-charcoal px-4 py-3 text-left">
          <div className="flex items-center gap-2">
            <BrandEmblem className="h-7 w-7" />
            <div className="leading-none">
              <p className="font-display text-sm font-extrabold tracking-tight text-[#FAF6EF]">
                Sido Mampir
              </p>
              <p className="mt-0.5 text-[8.5px] font-bold uppercase tracking-[0.14em] text-[#C8B9AA]">
                PECEL LELE MAS KOKO
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-bold tracking-wider text-gold">{table.code}</span>
        </div>

        {/* Thin zone color accent rule */}
        <div
          aria-hidden="true"
          className={cn('h-1.5 w-full', isLesehan ? 'bg-success' : 'bg-accent')}
        />

        <div className="flex flex-1 flex-col items-center px-5 pb-5 pt-4">
          <p
            className={cn(
              'text-[10.5px] font-extrabold uppercase tracking-[0.16em]',
              isLesehan ? 'text-success' : 'text-accent'
            )}
          >
            {table.zoneLabel}
          </p>
          <h2 className="mt-0.5 font-display text-[26px] font-extrabold leading-tight tracking-tight text-ink">
            {table.label}
          </h2>

          {/* High-contrast crisp QR frame */}
          <div className="mt-3.5 rounded-2xl border border-[#DDD2C1] bg-white p-3.5 shadow-[0_2px_10px_rgba(31,24,20,0.06)]">
            <QRCodeSVG
              value={targetUrl}
              size={168}
              level="M"
              bgColor="#FFFFFF"
              fgColor="#1F1814"
              aria-label={`QR Code pesan langsung ${table.label}`}
            />
          </div>

          <p className="mt-3.5 font-display text-sm font-extrabold text-ink">
            Scan, Pilih Menu &amp; Langsung Bayar
          </p>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            QRIS Warung (+1 Bonus Poin) · Tunai di Kasir
          </p>

          <button
            type="button"
            onClick={() => void handleCopyDirectLink(table)}
            className="no-print mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-white px-3 py-1.5 text-[11px] font-semibold text-ink hover:bg-surface-warm"
          >
            {copiedCode === table.code ? (
              <>
                <Check className="h-3.5 w-3.5 text-success" strokeWidth={2.2} aria-hidden="true" />
                <span className="text-success">Link Disalin</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
                <span>Salin Link Langsung</span>
              </>
            )}
          </button>
        </div>

        <div className="border-t border-[#E4D9C7] bg-[#F2E9DB] px-4 py-2 text-[10px] font-semibold text-ink-muted">
          Margasari, Luragung · Buka Setiap Hari 15.30 - 22.00 WIB
        </div>
      </article>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="no-print flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink sm:text-[28px]">
            Cetak Kartu QR Meja (6 Lesehan + 3 Meja Kursi)
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Setiap QR mengarah langsung ke halaman pesan &amp; bayar meja terkait tanpa perlu scroll
            panjang. Siap cetak A6 / laminating.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowDomainEditor((v) => !v)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-warm"
          >
            <Settings2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{showDomainEditor ? 'Tutup Domain' : 'Ubah Domain'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-white hover:bg-accent-hover"
          >
            <Printer className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Cetak / Simpan PDF</span>
          </button>
        </div>
      </div>

      {showDomainEditor ? (
        <div className="no-print mt-4 rounded-2xl border border-border bg-surface p-4">
          <label htmlFor="qr-base-url" className="block text-xs font-bold text-ink">
            Alamat Website Warung (tujuan scan QR)
          </label>
          <input
            id="qr-base-url"
            type="url"
            value={siteUrl}
            onChange={(e) => setSiteUrl(e.target.value.replace(/\/$/, ''))}
            placeholder="https://pecel-lele-sido-mampir.vercel.app"
            className="mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-ink focus:border-accent focus:bg-surface focus-visible:ring-2 focus-visible:ring-accent/30"
          />
        </div>
      ) : null}

      <section className="mt-6">
        <div className="no-print mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold text-ink">
            Area Lesehan (6 Meja: L1 - L6)
          </h2>
          <span className="rounded-full bg-success-tint px-3 py-1 text-xs font-bold text-success">
            Aksen Hijau Kemangi
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 print:gap-3">
          {lesehanTables.map(renderCard)}
        </div>
      </section>

      <section className="mt-8">
        <div className="no-print mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold text-ink">
            Meja Kursi (3 Meja: K1 - K3)
          </h2>
          <span className="rounded-full bg-accent/10 px-3 py-1 text-xs font-bold text-accent">
            Aksen Merah Sambal
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 print:gap-3">
          {kursiTables.map(renderCard)}
        </div>
      </section>
    </div>
  );
}
