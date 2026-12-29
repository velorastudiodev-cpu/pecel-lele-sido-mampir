import { NextResponse } from 'next/server';
import { searchMembers } from '@/lib/data-store';
import { requireStaffApi } from '@/lib/staff-auth';

export async function GET(request: Request) {
  const auth = await requireStaffApi(['admin']);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q') ?? '';
  const members = await searchMembers(q);
  return NextResponse.json({ members }, { status: 200 });
}
