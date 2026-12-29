import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { AdminShell } from '@/components/admin/AdminShell';
import { RealtimeOrdersBoard } from '@/components/admin/RealtimeOrdersBoard';
import { listOrders, listPendingClaims } from '@/lib/data-store';
import { getCurrentStaff } from '@/lib/staff-auth';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Monitor Pesanan Masuk Realtime',
  robots: { index: false, follow: false },
};

export default async function AdminOrdersPage() {
  const staff = await getCurrentStaff();
  if (!staff) redirect('/admin/login');

  const [orders, claims] = await Promise.all([
    listOrders('semua'),
    staff.role === 'admin' ? listPendingClaims() : Promise.resolve([]),
  ]);

  const pendingOrdersCount = orders.filter((o) => o.status === 'baru').length;

  return (
    <AdminShell
      staff={staff}
      isLocalPreview={!isSupabaseConfigured()}
      pendingOrdersCount={pendingOrdersCount}
      pendingClaimsCount={claims.length}
    >
      <RealtimeOrdersBoard initialOrders={orders} staffRole={staff.role} />
    </AdminShell>
  );
}
