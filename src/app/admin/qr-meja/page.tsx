import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { AdminShell } from '@/components/admin/AdminShell';
import { QrMejaPrintClient } from '@/components/admin/QrMejaPrintClient';
import { getStoreSettings, listOrders, listPendingClaims } from '@/lib/data-store';
import { getCurrentStaff } from '@/lib/staff-auth';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Cetak QR Code Meja',
  robots: { index: false, follow: false },
};

export default async function AdminQrMejaPage() {
  const staff = await getCurrentStaff();
  if (!staff) redirect('/admin/login');
  if (staff.role !== 'admin') redirect('/admin/pesanan');

  const [settings, orders, claims] = await Promise.all([
    getStoreSettings(),
    listOrders('baru'),
    listPendingClaims(),
  ]);

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://pecel-lele-sido-mampir.vercel.app';

  return (
    <AdminShell
      staff={staff}
      isLocalPreview={!isSupabaseConfigured()}
      pendingOrdersCount={orders.length}
      pendingClaimsCount={claims.length}
    >
      <QrMejaPrintClient
        defaultSiteUrl={siteUrl}
        defaultTotalTables={settings.totalTables}
      />
    </AdminShell>
  );
}
