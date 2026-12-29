import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { AdminShell } from '@/components/admin/AdminShell';
import { KasirPanelClient } from '@/components/admin/KasirPanelClient';
import {
  getStoreSettings,
  listOrders,
  listPendingClaims,
  searchMembers,
} from '@/lib/data-store';
import { getCurrentStaff } from '@/lib/staff-auth';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Panel Kasir & Validasi Poin',
  robots: { index: false, follow: false },
};

export default async function AdminHomePage() {
  const staff = await getCurrentStaff();
  if (!staff) redirect('/admin/login');
  if (staff.role === 'dapur') redirect('/admin/pesanan');

  const [claims, members, settings, orders] = await Promise.all([
    listPendingClaims(),
    searchMembers(''),
    getStoreSettings(),
    listOrders('semua'),
  ]);

  const pendingOrdersCount = orders.filter((o) => o.status === 'baru').length;

  return (
    <AdminShell
      staff={staff}
      isLocalPreview={!isSupabaseConfigured()}
      pendingOrdersCount={pendingOrdersCount}
      pendingClaimsCount={claims.length}
    >
      <KasirPanelClient
        initialClaims={claims}
        initialMembers={members}
        settings={settings}
        todayStats={{
          ordersCount: orders.length,
          pendingClaimsCount: claims.length,
        }}
      />
    </AdminShell>
  );
}
