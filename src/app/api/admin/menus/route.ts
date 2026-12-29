import { NextResponse } from 'next/server';
import { deleteMenu, getMenus, StoreError, upsertMenu } from '@/lib/data-store';
import { requireStaffApi } from '@/lib/staff-auth';
import { menuUpsertSchema } from '@/lib/validators';

export async function GET() {
  const auth = await requireStaffApi(['admin']);
  if (auth.error) return auth.error;

  const menus = await getMenus();
  return NextResponse.json({ menus }, { status: 200 });
}

export async function POST(request: Request) {
  const auth = await requireStaffApi(['admin']);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = menuUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Data menu tidak valid.' },
        { status: 400 }
      );
    }
    const menu = await upsertMenu(parsed.data);
    return NextResponse.json({ menu }, { status: parsed.data.id ? 200 : 201 });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Gagal menyimpan data menu.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  return POST(request);
}

export async function DELETE(request: Request) {
  const auth = await requireStaffApi(['admin']);
  if (auth.error) return auth.error;

  try {
    const body = (await request.json()) as { id?: string };
    if (!body.id) {
      return NextResponse.json({ error: 'ID menu wajib diisi.' }, { status: 400 });
    }
    await deleteMenu(body.id);
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Gagal menghapus menu.' }, { status: 500 });
  }
}
