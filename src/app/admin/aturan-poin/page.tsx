import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { AdminShell } from '@/components/admin/AdminShell';
import { PointsSettingsClient } from '@/components/admin/PointsSettingsClient';
import {
  getRewards,
  getStoreSettings,
  listOrders,
  listPendingClaims,
} from '@/lib/data-store';
import { getCurrentStaff, listStaffDeviceSlots } from '@/lib/staff-auth';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Aturan Poin & Katalog Hadiah',
  robots: { index: false, follow: false },
};

export default async function AdminPointsSettingsPage() {
  const staff = await getCurrentStaff();
  if (!staff) redirect('/admin/login');
  if (staff.role !== 'admin') redirect('/admin/pesanan');

  const [settings, rewards, orders, claims, deviceSlots] = await Promise.all([
    getStoreSettings(),
    getRewards(true),
    listOrders('baru'),
    listPendingClaims(),
    listStaffDeviceSlots(),
  ]);

  return (
    <AdminShell
      staff={staff}
      isLocalPreview={!isSupabaseConfigured()}
      pendingOrdersCount={orders.length}
      pendingClaimsCount={claims.length}
    >
      <PointsSettingsClient
        initialSettings={settings}
        initialRewards={rewards}
        initialDeviceSlots={deviceSlots}
      />
    </AdminShell>
  );
}
