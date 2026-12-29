import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  listStaffDeviceSlots,
  MAX_STAFF_DEVICES,
  requireStaffApi,
  resetStaffDeviceSlot,
} from '@/lib/staff-auth';

const resetSchema = z.object({
  staffId: z.string().min(1, 'ID staf wajib diisi.'),
});

export async function GET() {
  const auth = await requireStaffApi(['admin']);
  if (auth.error) return auth.error;

  const devices = await listStaffDeviceSlots();
  return NextResponse.json(
    {
      maxDevices: MAX_STAFF_DEVICES,
      boundCount: devices.filter((d) => d.isBound).length,
      devices,
    },
    { status: 200 }
  );
}

export async function DELETE(request: Request) {
  const auth = await requireStaffApi(['admin']);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Permintaan reset tidak valid.' },
        { status: 400 }
      );
    }

    await resetStaffDeviceSlot(parsed.data.staffId);
    const devices = await listStaffDeviceSlots();
    return NextResponse.json(
      {
        ok: true,
        maxDevices: MAX_STAFF_DEVICES,
        boundCount: devices.filter((d) => d.isBound).length,
        devices,
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal mereset perangkat.' },
      { status: 400 }
    );
  }
}
