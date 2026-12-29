import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { MemberAuthForm } from '@/components/member/MemberAuthForm';
import { MobileBottomNav } from '@/components/ui/MobileBottomNav';
import { getMemberById } from '@/lib/data-store';
import { getMemberSessionId } from '@/lib/member-session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Masuk atau Daftar Member Poin',
  description:
    'Daftar member Pecel Lele Sido Mampir Mas Koko cukup pakai Nomor HP dan Nama dalam 10 detik.',
  robots: { index: false, follow: false },
};

export default async function MemberLoginPage() {
  const memberId = await getMemberSessionId();
  if (memberId) {
    const member = await getMemberById(memberId);
    if (member) redirect('/member');
  }

  return (
    <div className="min-h-screen bg-bg pb-20 md:pb-0">
      <main id="konten-utama">
        <MemberAuthForm />
      </main>
      <MobileBottomNav />
    </div>
  );
}
