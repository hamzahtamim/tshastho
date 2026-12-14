import { NextRequest, NextResponse } from 'next/server';
import { GET as wallet_h } from '@/app/api/wallet/me/route';
import { POST as dues_h } from '@/app/api/orders/my-dues/route';
import { GET as rx_h } from '@/app/api/prescriptions/route';
import { GET as history_h } from '@/app/api/patients/me/medical-history/route';
import { GET as profile_h } from '@/app/api/user/profile/route';

export const dynamic = 'force-dynamic';

// Patient dashboard-er 5 ta call ek request-e (ek function, ek auth, ek DB connection).
export async function GET(req: NextRequest) {
  const call = async (fn: any, path: string, method: 'GET' | 'POST') => {
    try {
      const headers = new Headers(req.headers);
      headers.delete('content-length');
      if (method === 'POST') headers.set('content-type', 'application/json');
      const r = new NextRequest(new URL(path, req.url), {
        method,
        headers,
        ...(method === 'POST' ? { body: '{}' } : {}),
      });
      const res: Response = await fn(r);
      return res.ok ? await res.json() : null;
    } catch {
      return null;
    }
  };
  const [wallet, dues, rx, history, profile] = await Promise.all([
    call(wallet_h, '/api/wallet/me', 'GET'),
    call(dues_h, '/api/orders/my-dues', 'POST'),
    call(rx_h, '/api/prescriptions', 'GET'),
    call(history_h, '/api/patients/me/medical-history', 'GET'),
    call(profile_h, '/api/user/profile', 'GET'),
  ]);
  return NextResponse.json(
    { wallet, dues, rx, history, profile },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
