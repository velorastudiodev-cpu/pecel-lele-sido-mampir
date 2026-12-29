import { NextResponse } from 'next/server';
import { authenticateOrRegisterMember, StoreError } from '@/lib/data-store';
import {
  createMemberSessionToken,
  MEMBER_COOKIE_NAME,
  memberCookieOptions,
} from '@/lib/member-session';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { memberAuthSchema } from '@/lib/validators';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  if (!checkRateLimit(`member-auth:${ip}`, 15, 60_000)) {
    return NextResponse.json(
      { error: 'Terlalu banyak percobaan. Tunggu 1 menit lalu coba lagi.' },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = memberAuthSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Data formulir belum valid.' },
        { status: 400 }
      );
    }

    const { member, isNew } = await authenticateOrRegisterMember(
      parsed.data.phone,
      parsed.data.fullName
    );
    const token = createMemberSessionToken(member.id);
    const res = NextResponse.json({ member, isNew }, { status: 200 });
    res.cookies.set(MEMBER_COOKIE_NAME, token, memberCookieOptions());
    return res;
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Gagal memproses akun member.' }, { status: 500 });
  }
}
