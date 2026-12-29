import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { MemberAppHeader } from '@/components/member/MemberAppHeader';
import { MemberDashboardClient } from '@/components/member/MemberDashboardClient';
import { MobileBottomNav } from '@/components/ui/MobileBottomNav';
import { getMemberDashboard, getRewards } from '@/lib/data-store';
import { getMemberSessionId } from '@/lib/member-session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Kartu Member & Saldo Poin',
  description:
    'Kartu Member Digital QR, saldo poin, dan riwayat belanja Pecel Lele Sido Mampir Mas Koko.',
  robots: { index: false, follow: false },
};

export default async function MemberDashboardPage() {
  const memberId = await getMemberSessionId();
  if (!memberId) redirect('/member/masuk');

  const [dashboard, rewards] = await Promise.all([
    getMemberDashboard(memberId),
    getRewards(false),
  ]);

  if (!dashboard) redirect('/member/masuk');

  const minRewardCost = rewards.length > 0 ? Math.min(...rewards.map((r) => r.pointsCost)) : 9999;

  return (
    <div className="min-h-screen bg-bg pb-24 md:pb-10">
      <MemberAppHeader member={dashboard.member} />
      <MemberDashboardClient
        initialMember={dashboard.member}
        initialLedger={dashboard.ledger}
        initialActiveClaim={dashboard.activeClaim}
        rewards={rewards}
      />
      <MobileBottomNav
        memberPoints={dashboard.member.pointsBalance}
        hasRedeemableReward={dashboard.member.pointsBalance >= minRewardCost}
      />
    </div>
  );
}
