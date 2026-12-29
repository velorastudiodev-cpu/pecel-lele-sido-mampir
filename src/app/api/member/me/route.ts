import { NextResponse } from 'next/server';
import { getMemberDashboard } from '@/lib/data-store';
import { getMemberSessionId } from '@/lib/member-session';

export async function GET() {
  const memberId = await getMemberSessionId();
  if (!memberId) {
    return NextResponse.json({ error: 'Belum masuk akun member.' }, { status: 401 });
  }

  const data = await getMemberDashboard(memberId);
  if (!data) {
    return NextResponse.json({ error: 'Data member tidak ditemukan.' }, { status: 401 });
  }

  return NextResponse.json(data, { status: 200 });
}
