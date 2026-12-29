export type TableZone = 'lesehan' | 'kursi';

export interface WarungTable {
  code: string;
  zone: TableZone;
  number: string;
  label: string;
  shortLabel: string;
  zoneLabel: string;
}

export const WARUNG_TABLES: WarungTable[] = [
  { code: 'L1', zone: 'lesehan', number: '01', label: 'Lesehan 01', shortLabel: 'Lesehan 01', zoneLabel: 'Area Lesehan' },
  { code: 'L2', zone: 'lesehan', number: '02', label: 'Lesehan 02', shortLabel: 'Lesehan 02', zoneLabel: 'Area Lesehan' },
  { code: 'L3', zone: 'lesehan', number: '03', label: 'Lesehan 03', shortLabel: 'Lesehan 03', zoneLabel: 'Area Lesehan' },
  { code: 'L4', zone: 'lesehan', number: '04', label: 'Lesehan 04', shortLabel: 'Lesehan 04', zoneLabel: 'Area Lesehan' },
  { code: 'L5', zone: 'lesehan', number: '05', label: 'Lesehan 05', shortLabel: 'Lesehan 05', zoneLabel: 'Area Lesehan' },
  { code: 'L6', zone: 'lesehan', number: '06', label: 'Lesehan 06', shortLabel: 'Lesehan 06', zoneLabel: 'Area Lesehan' },
  { code: 'K1', zone: 'kursi', number: '01', label: 'Meja Kursi 01', shortLabel: 'Kursi 01', zoneLabel: 'Meja Kursi' },
  { code: 'K2', zone: 'kursi', number: '02', label: 'Meja Kursi 02', shortLabel: 'Kursi 02', zoneLabel: 'Meja Kursi' },
  { code: 'K3', zone: 'kursi', number: '03', label: 'Meja Kursi 03', shortLabel: 'Kursi 03', zoneLabel: 'Meja Kursi' },
];

const TABLE_BY_CODE = new Map(WARUNG_TABLES.map((t) => [t.code, t]));

/**
 * Normalizes query/input table code to canonical warung code (L1..L6, K1..K3),
 * while staying backward-compatible with legacy numeric table strings ("01".."09").
 */
export function normalizeTableCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!cleaned) return null;

  // Direct match: L1..L6, K1..K3
  if (TABLE_BY_CODE.has(cleaned)) return cleaned;

  // Handle zero-padded variants like L01 -> L1, K02 -> K2
  const prefMatch = cleaned.match(/^([LK])0*([1-9]\d*)$/);
  if (prefMatch) {
    const candidate = `${prefMatch[1]}${prefMatch[2]}`;
    if (TABLE_BY_CODE.has(candidate)) return candidate;
  }

  // Handle word-based aliases like LESEHAN1 or KURSI2
  const wordMatch = cleaned.match(/^(LESEHAN|KURSI)0*([1-9]\d*)$/);
  if (wordMatch) {
    const prefix = wordMatch[1] === 'LESEHAN' ? 'L' : 'K';
    const candidate = `${prefix}${wordMatch[2]}`;
    if (TABLE_BY_CODE.has(candidate)) return candidate;
  }

  // Legacy numeric mapping: 1..6 -> L1..L6, 7..9 -> K1..K3
  const numMatch = cleaned.match(/^0*([1-9]\d*)$/);
  if (numMatch) {
    const n = Number(numMatch[1]);
    if (n >= 1 && n <= 6) return `L${n}`;
    if (n >= 7 && n <= 9) return `K${n - 6}`;
    return String(n).padStart(2, '0');
  }

  return cleaned.slice(0, 12);
}

export function getWarungTable(code: string | null | undefined): WarungTable | null {
  const norm = normalizeTableCode(code);
  if (!norm) return null;
  return TABLE_BY_CODE.get(norm) ?? null;
}

export function formatTableLabel(code: string | null | undefined): string {
  if (!code) return 'Meja';
  const found = getWarungTable(code);
  if (found) return found.label;
  return `Meja ${code}`;
}
