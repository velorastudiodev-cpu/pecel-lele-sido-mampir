import { NextResponse, type NextRequest } from 'next/server';
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from '@/lib/rate-limit';

type AppSurface = 'all' | 'public' | 'admin';

function getAppSurface(): AppSurface {
  const raw = process.env.APP_SURFACE?.trim().toLowerCase();
  if (raw === 'public' || raw === 'admin') return raw;
  return 'all';
}

function getPublicSiteOrigin(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://pecel-lele-sido-mampir.vercel.app'
  ).replace(/\/$/, '');
}

function attachSecurityHeaders(res: NextResponse, isAdminSurface: boolean): NextResponse {
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('X-Frame-Options', 'DENY');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.headers.set('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
  if (isAdminSurface) {
    res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  }
  return res;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const surface = getAppSurface();
  const ip = getClientIp(request);

  // 1. Strict surface isolation between Public Storefront and Private Admin Portal
  if (surface === 'public') {
    if (pathname === '/admin' || pathname.startsWith('/admin/') || pathname.startsWith('/api/admin')) {
      return attachSecurityHeaders(
        NextResponse.json({ error: 'Not Found' }, { status: 404 }),
        false
      );
    }
  } else if (surface === 'admin') {
    if (pathname === '/') {
      const target = request.nextUrl.clone();
      target.pathname = '/admin';
      return attachSecurityHeaders(NextResponse.redirect(target), true);
    }
    if (
      pathname === '/pesan' ||
      pathname.startsWith('/pesan/') ||
      pathname === '/member' ||
      pathname.startsWith('/member/')
    ) {
      return attachSecurityHeaders(
        NextResponse.redirect(`${getPublicSiteOrigin()}${pathname}${search}`),
        true
      );
    }
  }

  // 2. Anti-DDoS & Anti-Brute-Force layered rate limits
  if (pathname === '/api/admin/auth' && request.method === 'POST') {
    if (!checkRateLimit(`edge:admin-login:${ip}`, 8, 5 * 60_000)) {
      return attachSecurityHeaders(
        rateLimitExceededResponse(
          'Terlalu banyak percobaan login. Tunggu 5 menit lalu coba lagi.',
          300
        ),
        surface === 'admin'
      );
    }
  } else if (pathname === '/api/orders' && request.method === 'POST') {
    if (!checkRateLimit(`edge:orders-post:${ip}`, 12, 60_000)) {
      return attachSecurityHeaders(
        rateLimitExceededResponse('Terlalu banyak pesanan dalam waktu singkat. Coba sebentar lagi.', 30),
        surface === 'admin'
      );
    }
  } else if (pathname.startsWith('/api/member/')) {
    if (!checkRateLimit(`edge:member-api:${ip}`, 25, 60_000)) {
      return attachSecurityHeaders(
        rateLimitExceededResponse('Terlalu banyak permintaan member. Tunggu sebentar.', 30),
        surface === 'admin'
      );
    }
  } else if (pathname.startsWith('/api/')) {
    if (!checkRateLimit(`edge:api:${ip}`, 60, 60_000)) {
      return attachSecurityHeaders(
        rateLimitExceededResponse('Batas permintaan API tercapai. Tunggu beberapa detik.', 30),
        surface === 'admin'
      );
    }
  } else {
    // Public HTML flood protection (still generous for real families sharing Wi-Fi)
    if (!checkRateLimit(`edge:page:${ip}`, 120, 60_000)) {
      return attachSecurityHeaders(
        new NextResponse('Terlalu banyak permintaan. Coba muat ulang dalam 30 detik.', {
          status: 429,
          headers: { 'Retry-After': '30' },
        }),
        surface === 'admin'
      );
    }
  }

  return attachSecurityHeaders(NextResponse.next(), surface === 'admin');
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icons/|images/|sw.js|manifest.webmanifest).*)',
  ],
};
