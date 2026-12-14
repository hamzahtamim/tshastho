import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  const fallback = 'fallback_secret_for_development_only';

  if (!secret || secret === fallback) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('FATAL: JWT_SECRET is missing or insecure in proxy.');
    }
    return fallback;
  }
  return secret;
};

const SECRET_KEY = new TextEncoder().encode(getJwtSecret());

export async function proxy(request: NextRequest) {
  // P2-14 FIX: CSRF Protection via Origin Check
  const mutatingMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];
  if (mutatingMethods.includes(request.method)) {
    const pathname = request.nextUrl.pathname;
    
    // Exclude webhooks and payment gateway callbacks (server-to-server)
    const isWebhook = pathname.includes('/api/webhooks/') || 
                      pathname.includes('/api/payments/sslcommerz/');

    if (!isWebhook) {
      const origin = request.headers.get('origin');
      const host = request.headers.get('host') || request.headers.get('x-forwarded-host');
      
      if (origin && host) {
        try {
          const originHost = new URL(origin).host;
          if (originHost !== host) {
            if (process.env.NODE_ENV === 'development') {
              console.warn('[CSRF_DEV_BYPASS] Origin mismatch, but bypassing in development.');
            } else {
              console.warn('[CSRF_BLOCKED] Origin mismatch. Origin:', originHost, 'Host:', host);
              return new NextResponse('CSRF Protection: Origin mismatch', { status: 403 });
            }
          }
        } catch (error) {
          return new NextResponse('CSRF Protection: Invalid Origin', { status: 403 });
        }
      }
    }
  }

  const token = request.cookies.get('tshastho_session')?.value;

  // API routes that don't require authentication
  const publicApiRoutes = ['/api/auth/login', '/api/auth/logout', '/api/auth/me'];
  const isPublicApi = publicApiRoutes.some(route => request.nextUrl.pathname.startsWith(route));

  // Protected page routes
  const protectedRoutes = ['/dashboard', '/profile', '/admin', '/doctor', '/pharmacy', '/diagnostic', '/staff', '/wallet', '/hospital', '/international', '/blood-bank/dashboard', '/blood-bank/prices', '/blood-bank/reports', '/blood-bank/memo', '/blood-bank/requests', '/blood-bank/profile'];
  const isProtectedPage = [...protectedRoutes, '/doctors/book'].some(
    route => request.nextUrl.pathname === route || request.nextUrl.pathname.startsWith(route + '/')
  );

  if (isPublicApi) {
    return NextResponse.next();
  }

  if (isProtectedPage) {
    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    try {
      const { payload } = await jwtVerify(token, SECRET_KEY);
      const role = String(payload.role || '');
      const path = request.nextUrl.pathname;
      const guards: Array<[string, string[]]> = [
        ['/admin', ['SUPER_ADMIN', 'MARKETING_MANAGER']],
        ['/doctor', ['DOCTOR', 'DOCTOR_STAFF']],
        ['/pharmacy', ['PHARMACY_OWNER', 'PHARMACY_STAFF']],
        ['/diagnostic', ['DIAGNOSTIC_OWNER', 'DIAGNOSTIC_STAFF']],
        ['/hospital', ['HOSPITAL_ADMIN']],
        ['/blood-bank/dashboard', ['BLOOD_BANK_ADMIN', 'BLOOD_BANK_OWNER', 'BLOOD_BANK_STAFF']],
        ['/blood-bank/prices', ['BLOOD_BANK_ADMIN', 'BLOOD_BANK_OWNER', 'BLOOD_BANK_STAFF']],
        ['/blood-bank/reports', ['BLOOD_BANK_ADMIN', 'BLOOD_BANK_OWNER', 'BLOOD_BANK_STAFF']],
        ['/blood-bank/memo', ['BLOOD_BANK_ADMIN', 'BLOOD_BANK_OWNER', 'BLOOD_BANK_STAFF']],
        ['/blood-bank/requests', ['BLOOD_BANK_ADMIN', 'BLOOD_BANK_OWNER', 'BLOOD_BANK_STAFF']],
      ];
      if (role !== 'SUPER_ADMIN') {
        for (const [prefix, allowed] of guards) {
          if ((path === prefix || path.startsWith(prefix + '/')) && !allowed.includes(role)) {
            return NextResponse.redirect(new URL('/dashboard', request.url));
          }
        }
      }
      return NextResponse.next();
    } catch (error) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/api/:path*',
    '/admin/:path*',
    '/blood-bank/dashboard/:path*',
    '/blood-bank/memo/:path*',
    '/blood-bank/prices/:path*',
    '/blood-bank/profile/:path*',
    '/blood-bank/reports/:path*',
    '/blood-bank/requests/:path*',
    '/dashboard/:path*',
    '/diagnostic/:path*',
    '/doctor/:path*',
    '/doctors/book/:path*',
    '/hospital/:path*',
    '/international/:path*',
    '/pharmacy/:path*',
    '/profile/:path*',
    '/staff/:path*',
    '/wallet/:path*',
  ],
};
