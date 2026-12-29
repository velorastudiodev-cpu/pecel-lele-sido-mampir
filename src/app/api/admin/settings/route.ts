import { NextResponse } from 'next/server';
import {
  getRewards,
  getStoreSettings,
  StoreError,
  updateSettingsAndRewards,
} from '@/lib/data-store';
import { requireStaffApi } from '@/lib/staff-auth';
import { settingsUpdateSchema } from '@/lib/validators';

export async function GET() {
  const auth = await requireStaffApi(['admin']);
  if (auth.error) return auth.error;

  const [settings, rewards] = await Promise.all([getStoreSettings(), getRewards(true)]);
  return NextResponse.json({ settings, rewards }, { status: 200 });
}

export async function PATCH(request: Request) {
  const auth = await requireStaffApi(['admin']);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = settingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Data pengaturan tidak valid.' },
        { status: 400 }
      );
    }

    const result = await updateSettingsAndRewards(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Gagal menyimpan pengaturan.' }, { status: 500 });
  }
}
