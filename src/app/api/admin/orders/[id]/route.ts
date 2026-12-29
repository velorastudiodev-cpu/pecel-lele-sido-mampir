import { NextResponse } from 'next/server';
import { StoreError, updateOrderStatus } from '@/lib/data-store';
import { requireStaffApi } from '@/lib/staff-auth';
import { updateOrderStatusSchema } from '@/lib/validators';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaffApi(['admin', 'dapur']);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateOrderStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Status pesanan tidak valid.' },
        { status: 400 }
      );
    }

    const result = await updateOrderStatus({
      orderId: id,
      status: parsed.data.status,
      awardPoints: parsed.data.awardPoints,
      staff: auth.staff,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Gagal memperbarui status pesanan.' }, { status: 500 });
  }
}
