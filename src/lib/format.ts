export const WARUNG_INFO = {
  brandShort: 'Sido Mampir',
  brandFull: 'Pecel Lele Sido Mampir Mas Koko',
  tagline: 'Lele Juara, Sambal Uleg Dadakan, Luas untuk Keluarga.',
  address:
    'Jl. Raya Luragung - Kuningan, Margasari, Kec. Luragung, Kabupaten Kuningan, Jawa Barat 45581',
  addressShort: 'Margasari, Luragung, Kuningan',
  hoursDisplay: '15.30 - 22.00 WIB',
  openHour: 15,
  openMinute: 30,
  closeHour: 22,
  closeMinute: 0,
  defaultMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Pecel+Lele+Sido+Mampir+Mas+Koko+Jl.+Raya+Luragung+Kuningan+Margasari+45581',
} as const;

const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const sign = safe < 0 ? '-' : '';
  return `${sign}Rp ${rupiahFormatter.format(Math.abs(safe))}`;
}

export function normalizePhoneID(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;

  let canonical = digits;
  if (canonical.startsWith('0')) {
    canonical = `62${canonical.slice(1)}`;
  } else if (canonical.startsWith('8')) {
    canonical = `62${canonical}`;
  }

  if (!/^628\d{7,13}$/.test(canonical)) {
    return null;
  }

  return canonical;
}

export function formatPhoneDisplay(canonical: string): string {
  const digits = canonical.replace(/\D/g, '');
  const local = digits.startsWith('62') ? `0${digits.slice(2)}` : digits;
  if (local.length >= 10) {
    return `${local.slice(0, 4)}-${local.slice(4, 8)}-${local.slice(8)}`;
  }
  return local;
}

export function formatWIB(input: string | Date): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return '-';
  const formatted = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  return `${formatted.replace(':', '.')} WIB`;
}

export function formatTimeWIB(input: string | Date): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return '-';
  const formatted = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  return `${formatted.replace(':', '.')} WIB`;
}

export function isWarungOpenWIB(now: Date = new Date()): {
  isOpen: boolean;
  label: string;
  shortLabel: string;
} {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const currentMinutes = hour * 60 + minute;
  const openMinutes = WARUNG_INFO.openHour * 60 + WARUNG_INFO.openMinute;
  const closeMinutes = WARUNG_INFO.closeHour * 60 + WARUNG_INFO.closeMinute;

  const isOpen = currentMinutes >= openMinutes && currentMinutes < closeMinutes;

  return {
    isOpen,
    label: isOpen
      ? `Buka ${WARUNG_INFO.hoursDisplay} · Margasari, Luragung`
      : `Tutup · Buka lagi pukul 15.30 WIB`,
    shortLabel: isOpen ? 'Buka Sekarang' : 'Buka 15.30 WIB',
  };
}

export function getWarungMapsUrl(): string {
  const custom = process.env.NEXT_PUBLIC_WARUNG_MAPS_URL?.trim();
  return custom || WARUNG_INFO.defaultMapsUrl;
}

export function buildWhatsAppUrl(message: string, overrideNumber?: string | null): string | null {
  const raw = overrideNumber || process.env.NEXT_PUBLIC_WARUNG_WA_NUMBER || '';
  const normalized = normalizePhoneID(raw);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
