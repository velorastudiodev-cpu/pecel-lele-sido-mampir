import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from '@/lib/rate-limit';
import {
  authenticateLocalStaff,
  bindOrVerifyStaffDevice,
  deviceCookieOptions,
  isEmailAllowedStaff,
  LOCAL_STAFF_COOKIE,
  signDeviceCookie,
  signLocalStaffToken,
  STAFF_DEVICE_COOKIE,
  verifyDeviceCookie,
} from '@/lib/staff-auth';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getAdminSupabaseClient } from '@/lib/supabase/admin';

const loginSchema = z.object({
  email: z.string().trim().email('Format email staf tidak valid.'),
  password: z.string().min(4, 'Password minimal 4 karakter.'),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  if (!checkRateLimit(`admin-auth:${ip}`, 6, 5 * 60_000)) {
    return rateLimitExceededResponse(
      'Terlalu banyak percobaan login gagal. Tunggu 5 menit lalu coba lagi.',
      300
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Email atau password tidak valid.' },
        { status: 400 }
      );
    }

    if (!isEmailAllowedStaff(parsed.data.email)) {
      return NextResponse.json(
        { error: 'Akses ditolak. Portal ini hanya mengizinkan akun Developer & HP Ibu.' },
        { status: 403 }
      );
    }

    const cookieStore = await cookies();
    const existingCookieDeviceId = verifyDeviceCookie(cookieStore.get(STAFF_DEVICE_COOKIE)?.value);
    const userAgent = request.headers.get('user-agent');

    if (!isSupabaseConfigured()) {
      const staff = authenticateLocalStaff(parsed.data.email, parsed.data.password);
      if (!staff) {
        return NextResponse.json(
          { error: 'Email atau password staf lokal salah.' },
          { status: 401 }
        );
      }
      const binding = await bindOrVerifyStaffDevice({
        staffId: staff.id,
        email: staff.email,
        existingCookieDeviceId,
        userAgent,
      });
      if (!binding.ok) {
        return NextResponse.json({ error: binding.reason }, { status: 403 });
      }

      const res = NextResponse.json(
        { staff, deviceBound: true, newlyRegisteredDevice: binding.isNewlyBound },
        { status: 200 }
      );
      res.cookies.set(LOCAL_STAFF_COOKIE, signLocalStaffToken(staff.email), {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });
      res.cookies.set(STAFF_DEVICE_COOKIE, signDeviceCookie(binding.deviceId), deviceCookieOptions());
      return res;
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Konfigurasi Supabase belum siap.' }, { status: 500 });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    if (error || !data.user) {
      return NextResponse.json({ error: 'Email atau password salah.' }, { status: 401 });
    }

    const reader = getAdminSupabaseClient() ?? supabase;
    const { data: profile } = await reader
      .from('staff_profiles')
      .select('id, email, full_name, role, is_active')
      .eq('id', data.user.id)
      .eq('is_active', true)
      .maybeSingle();

    if (!profile || !isEmailAllowedStaff(profile.email)) {
      await supabase.auth.signOut({ scope: 'local' });
      return NextResponse.json(
        { error: 'Akun ini tidak masuk daftar 2 pengguna resmi warung.' },
        { status: 403 }
      );
    }

    const binding = await bindOrVerifyStaffDevice({
      staffId: profile.id,
      email: profile.email,
      existingCookieDeviceId,
      userAgent,
    });

    if (!binding.ok) {
      await supabase.auth.signOut({ scope: 'local' });
      return NextResponse.json({ error: binding.reason }, { status: 403 });
    }

    const res = NextResponse.json(
      {
        staff: {
          id: profile.id,
          email: profile.email,
          fullName: profile.full_name,
          role: profile.role,
        },
        deviceBound: true,
        newlyRegisteredDevice: binding.isNewlyBound,
      },
      { status: 200 }
    );
    res.cookies.set(STAFF_DEVICE_COOKIE, signDeviceCookie(binding.deviceId), deviceCookieOptions());
    return res;
  } catch {
    return NextResponse.json({ error: 'Gagal memproses login staf.' }, { status: 500 });
  }
}

export async function DELETE() {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) await supabase.auth.signOut({ scope: 'local' });
  }
  const res = NextResponse.json({ ok: true }, { status: 200 });
  res.cookies.set(LOCAL_STAFF_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return res;
}
