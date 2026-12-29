import { NextResponse } from 'next/server';
import {
  decideRedemptionClaim,
  listPendingClaims,
  lookupClaimByCode,
  StoreError,
} from '@/lib/data-store';
import { requireStaffApi } from '@/lib/staff-auth';
import { verifyClaimDecisionSchema } from '@/lib/validators';

export async function GET(request: Request) {
  const auth = await requireStaffApi(['admin']);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code')?.trim();

  try {
    if (!code) {
      const claims = await listPendingClaims();
      return NextResponse.json({ claims }, { status: 200 });
    }
    const claim = await lookupClaimByCode(code);
    return NextResponse.json({ claim }, { status: 200 });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Gagal memeriksa kode klaim.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireStaffApi(['admin']);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = verifyClaimDecisionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Data verifikasi klaim tidak valid.' },
        { status: 400 }
      );
    }

    const result = await decideRedemptionClaim(
      parsed.data.claimCode,
      parsed.data.decision,
      auth.staff.id
    );
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Gagal memproses klaim tukar poin.' }, { status: 500 });
  }
}
