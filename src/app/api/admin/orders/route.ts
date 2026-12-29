import { NextResponse } from 'next/server';
import { listOrders } from '@/lib/data-store';
import { requireStaffApi } from '@/lib/staff-auth';
import type { OrderStatus } from '@/lib/types';

export async function GET(request: Request) {
  const auth = await requireStaffApi(['admin', 'dapur']);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const status = (searchParams.get('status') ?? 'semua') as OrderStatus | 'semua';
  const orders = await listOrders(status);
  return NextResponse.json({ orders }, { status: 200 });
}
