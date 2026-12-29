import Link from 'next/link';
import { MapPin, MessageCircle, ShoppingBag } from 'lucide-react';
import {
  buildWhatsAppUrl,
  formatRupiah,
  getWarungMapsUrl,
  WARUNG_INFO,
} from '@/lib/format';
import type { Member, RewardItem, StoreSettings } from '@/lib/types';

interface PointsAndLocationSectionProps {
  rewards: RewardItem[];
  settings: StoreSettings;
  member: Member | null;
}

export function PointsAndLocationSection({
  rewards,
  settings,
  member,
}: PointsAndLocationSectionProps) {
  const mapsUrl = getWarungMapsUrl();
  const waUrl = buildWhatsAppUrl(
    'Halo Mas Koko, saya mau tanya menu atau pesan di Pecel Lele Sido Mampir Luragung.',
    settings.whatsappNumber
  );

  const steps = [
    {
      num: '01',
      title: 'Daftar 10 Detik',
      desc: 'Masukkan Nomor HP & Nama, langsung dapat Kartu QR Member di HP.',
    },
    {
      num: '02',
      title: 'Scan di Kasir (QRIS / Tunai)',
      desc: settings.qrisBonusEnabled
        ? `Tunjukkan QR Member saat bayar. Dapat +${settings.qrisBonusPoints} Bonus Poin untuk pembayaran QRIS min. ${formatRupiah(settings.qrisBonusMinIdr)}.`
        : 'Tunjukkan QR Member saat bayar QRIS maupun tunai untuk langsung mencatat poin.',
    },
    {
      num: '03',
      title: 'Tukar Menu Tatap Muka',
      desc: 'Pilih menu hadiah di aplikasi, lalu tunjukkan barcode/QR klaim langsung ke Mas Koko untuk dikonfirmasi.',
    },
  ];

  return (
    <>
      <section
        id="poin-hadiah"
        className="scroll-mt-20 border-y border-border bg-surface-warm py-14 lg:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-[26px] font-bold leading-[1.18] tracking-[-0.02em] text-ink sm:text-[34px]">
              Cukup Nomor HP &amp; Nama, Kumpulkan Poin Setiap Makan
            </h2>
            <p className="mt-2.5 text-[15px] text-ink-muted sm:text-base">
              Tanpa ribet email atau password. Belanja {formatRupiah(settings.pointUnitIdr)} = 1
              Poin, berlaku untuk bayar QRIS maupun tunai di kasir.
            </p>
          </div>

          <ol className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-3 md:gap-8">
            {steps.map((step) => (
              <li key={step.num} className="flex items-start gap-4">
                <span className="tabular-nums font-display text-3xl font-extrabold leading-none text-accent sm:text-4xl">
                  {step.num}
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-ink">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">{step.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-16">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-[24px] font-bold leading-[1.2] tracking-[-0.02em] text-ink sm:text-[30px]">
              Menu yang Bisa Ditukar Poin di Kasir
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Penukaran dilakukan langsung secara tatap muka bersama Admin Mas Koko di warung.
            </p>
          </div>
          <Link
            href={member ? '/member/tukar' : '/member/masuk'}
            className="inline-flex min-h-11 items-center text-sm font-bold text-accent hover:text-accent-hover"
          >
            {member ? 'Buka Halaman Tukar Poin' : 'Daftar Member Sekarang'}
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rewards.map((reward) => (
            <div
              key={reward.id}
              className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5"
            >
              <div>
                <span className="tabular-nums inline-flex rounded-full bg-gold-tint px-3 py-1 text-xs font-bold text-gold-ink">
                  {reward.pointsCost} Poin
                </span>
                <h3 className="mt-3 font-display text-lg font-bold leading-snug text-ink">
                  {reward.title}
                </h3>
              </div>
              <p className="tabular-nums mt-2 text-sm text-ink-muted">
                Senilai {formatRupiah(reward.approxValueIdr)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <footer id="lokasi" className="scroll-mt-20 bg-charcoal text-bg">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-9 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-10">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-display text-lg font-bold text-white">
                {WARUNG_INFO.brandShort} · Pecel Lele Mas Koko
              </p>
              <span className="inline-flex rounded-full bg-success px-3 py-1 text-xs font-semibold text-white">
                Buka Setiap Hari {WARUNG_INFO.hoursDisplay}
              </span>
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#D8CEC2]">
              {WARUNG_INFO.address}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#BFB3A5]">
              <Link href="/pesan" className="underline-offset-4 hover:text-white hover:underline">
                Self-Order Meja / Bungkus
              </Link>
              <Link href="/member" className="underline-offset-4 hover:text-white hover:underline">
                Kartu Member Poin
              </Link>
              <Link
                href="/admin/login"
                className="underline-offset-4 hover:text-white hover:underline"
              >
                Panel Kasir &amp; Dapur
              </Link>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-success px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Chat WhatsApp</span>
              </a>
            ) : (
              <Link
                href="/pesan"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-success px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                <ShoppingBag className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Pesan dari Meja</span>
              </Link>
            )}
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#52463D] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              <MapPin className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Buka Google Maps</span>
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
