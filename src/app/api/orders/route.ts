import { NextResponse } from 'next/server';
import { createOrder, getOrderByCode, StoreError } from '@/lib/data-store';
import { getMemberSessionId } from '@/lib/member-session';
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from '@/lib/rate-limit';
import { createOrderSchema } from '@/lib/validators';

export async function GET(request: Request) {
  const ip = getClientIp(request);
  if (!checkRateLimit(`orders-get:${ip}`, 40, 60_000)) {
    return rateLimitExceededResponse('Terlalu banyak permintaan cek status pesanan.', 20);
  }
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code')?.trim();
  if (!code) {
    return NextResponse.json({ error: 'Kode pesanan wajib diisi.' }, { status: 400 });
  }

  const order = await getOrderByCode(code);
  if (!order) {
    return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
  }

  return NextResponse.json({ order }, { status: 200 });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  if (!checkRateLimit(`orders-create:${ip}`, 10, 60_000)) {
    return rateLimitExceededResponse(
      'Terlalu banyak kiriman pesanan. Tunggu sebentar lalu coba lagi.',
      30
    );
  }

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > 16_384) {
    return NextResponse.json({ error: 'Ukuran data pesanan terlalu besar.' }, { status: 413 });
  }

  try {
    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Data pesanan belum lengkap.' },
        { status: 400 }
      );
    }

    const sessionMemberId = await getMemberSessionId();
    const order = await createOrder(parsed.data, sessionMemberId);
    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Gagal mengirim pesanan ke dapur.' }, { status: 500 });
  }
}
