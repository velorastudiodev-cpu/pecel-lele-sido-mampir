import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { StaffLoginForm } from '@/components/admin/StaffLoginForm';
import { getCurrentStaff } from '@/lib/staff-auth';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Login Staf Kasir & Dapur',
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const staff = await getCurrentStaff();
  if (staff) {
    redirect(staff.role === 'dapur' ? '/admin/pesanan' : '/admin');
  }

  return (
    <main id="konten-utama" className="min-h-screen bg-bg">
      <StaffLoginForm isLocalPreview={!isSupabaseConfigured()} />
    </main>
  );
}
