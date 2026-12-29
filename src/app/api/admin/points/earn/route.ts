import { NextResponse } from 'next/server';
import { earnPointsForMember, StoreError } from '@/lib/data-store';
import { requireStaffApi } from '@/lib/staff-auth';
import { earnPointsSchema } from '@/lib/validators';

export async function POST(request: Request) {
  const auth = await requireStaffApi(['admin']);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = earnPointsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Data transaksi poin tidak valid.' },
        { status: 400 }
      );
    }

    const result = await earnPointsForMember({
      memberId: parsed.data.memberId,
      amountIdr: parsed.data.amountIdr,
      paymentMethod: parsed.data.paymentMethod,
      staffId: auth.staff.id,
      note: parsed.data.note,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Gagal mencatat poin transaksi.' }, { status: 500 });
  }
}
