import type { Metadata } from 'next';
import { SelfOrderClient } from '@/components/order/SelfOrderClient';
import { getMemberById, getMenus, getStoreSettings } from '@/lib/data-store';
import { getMemberSessionId } from '@/lib/member-session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Pesan Menu Meja',
  description:
    'Pilih menu Pecel Lele, Pecel Ayam, Bebek, dan minuman langsung dari meja Anda di Warung Sido Mampir Mas Koko Luragung. Bayar tunai atau QRIS.',
  alternates: { canonical: '/pesan' },
};

interface PesanPageProps {
  searchParams: Promise<{ meja?: string; tambah?: string }>;
}

export default async function PesanPage({ searchParams }: PesanPageProps) {
  const params = await searchParams;
  const [menus, settings, memberId] = await Promise.all([
    getMenus(),
    getStoreSettings(),
    getMemberSessionId(),
  ]);
  const member = memberId ? await getMemberById(memberId) : null;

  const rawMeja = params.meja?.replace(/\D/g, '');
  const initialTable = rawMeja ? rawMeja.padStart(2, '0') : null;
  const initialAddSlug = params.tambah?.trim() || null;

  return (
    <SelfOrderClient
      menus={menus}
      settings={settings}
      member={member}
      initialTable={initialTable}
      initialAddSlug={initialAddSlug}
    />
  );
}
