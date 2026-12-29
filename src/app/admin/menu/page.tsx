import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { AdminShell } from '@/components/admin/AdminShell';
import { MenuManagerClient } from '@/components/admin/MenuManagerClient';
import {
  getMenus,
  getStoreSettings,
  listOrders,
  listPendingClaims,
} from '@/lib/data-store';
import { getCurrentStaff } from '@/lib/staff-auth';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Kelola Menu & Foto Warung',
  robots: { index: false, follow: false },
};

export default async function AdminMenuPage() {
  const staff = await getCurrentStaff();
  if (!staff) redirect('/admin/login');
  if (staff.role !== 'admin') redirect('/admin/pesanan');

  const [menus, settings, orders, claims] = await Promise.all([
    getMenus(),
    getStoreSettings(),
    listOrders('baru'),
    listPendingClaims(),
  ]);

  return (
    <AdminShell
      staff={staff}
      isLocalPreview={!isSupabaseConfigured()}
      pendingOrdersCount={orders.length}
      pendingClaimsCount={claims.length}
    >
      <MenuManagerClient initialMenus={menus} initialSettings={settings} />
    </AdminShell>
  );
}
