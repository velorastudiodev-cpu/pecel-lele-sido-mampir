import { NextResponse } from 'next/server';
import { cancelRedemptionClaim, createRedemptionClaim, StoreError } from '@/lib/data-store';
import { getMemberSessionId } from '@/lib/member-session';
import { createClaimSchema, deleteClaimSchema } from '@/lib/validators';

export async function POST(request: Request) {
  const memberId = await getMemberSessionId();
  if (!memberId) {
    return NextResponse.json(
      { error: 'Silakan masuk menggunakan Nomor HP terlebih dahulu.' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createClaimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Pilihan hadiah tidak valid.' },
        { status: 400 }
      );
    }

    const claim = await createRedemptionClaim(memberId, parsed.data.rewardId);
    return NextResponse.json({ claim }, { status: 201 });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Gagal membuat voucher klaim.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const memberId = await getMemberSessionId();
  if (!memberId) {
    return NextResponse.json({ error: 'Sesi member tidak aktif.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = deleteClaimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'ID voucher tidak valid.' }, { status: 400 });
    }

    await cancelRedemptionClaim(memberId, parsed.data.claimId);
    return NextResponse.json({ status: 'cancelled' }, { status: 200 });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Gagal membatalkan voucher.' }, { status: 500 });
  }
}
