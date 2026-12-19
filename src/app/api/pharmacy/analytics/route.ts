import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { dhakaToday, dhakaDateKey } from '@/lib/tz';
import {
  getTopSelling,
  getDeadStock,
  getCategoryPerformance,
  getDailyTrend,
  getCustomerSegmentation,
  getProfitMargins,
} from '@/lib/pharmacy/analytics';
import { errorResponse, ErrorCodes } from '@/lib/errors';

async function getPharmacyId(user: any) {
  if (user.role === 'PHARMACY_OWNER') {
    const p = await prisma.pharmacy.findFirst({ where: { userId: user.id } });
    return p?.id || null;
  }
  return user.parentPharmacyId;
}

export async function GET(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const pharmacyId = await getPharmacyId(user);
  if (!pharmacyId) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Pharmacy not found', 404);

  const url = new URL(req.url);
  // Exact Dhaka calendar range: "last 90 days" = today (Asia/Dhaka) plus the
  // 89 Dhaka days before it. The old from=now-90d timestamp made the trend
  // render 91 buckets (ceil(diff)+1) while top/margins/categories used a
  // rolling 90x24h window, so the tabs disagreed and no exact dates could
  // be captioned. Every section now shares this one from/to.
  const daysParam = Number(url.searchParams.get('days'));
  const legacyFrom = url.searchParams.get('from') ? new Date(url.searchParams.get('from')!) : null;
  const days = Number.isInteger(daysParam) && daysParam >= 1 && daysParam <= 365
    ? daysParam
    : legacyFrom && !Number.isNaN(legacyFrom.getTime())
      ? Math.max(1, Math.min(365, Math.round((Date.now() - legacyFrom.getTime()) / 86400000)))
      : 90;
  const todayStart = dhakaToday().start;
  const from = new Date(todayStart.getTime() - (days - 1) * 86400000);
  const to = new Date(todayStart.getTime() + 86400000 - 1); // end of today, Dhaka

  const [topSelling, deadStock, categories, trend, segments, margins] = await Promise.all([
    getTopSelling({ pharmacyId, from, to, limit: 10 }),
    getDeadStock({ pharmacyId, days: 90, limit: 20 }),
    getCategoryPerformance({ pharmacyId, from, to }),
    getDailyTrend({ pharmacyId, days }),
    getCustomerSegmentation(pharmacyId),
    getProfitMargins({ pharmacyId, from, to, limit: 10 }),
  ]);

  const itemsSold = topSelling.reduce((s: number, x: any) => s + Number(x.quantity || 0), 0);
  return NextResponse.json({
    success: true, itemsSold,
    range: { days, fromDate: dhakaDateKey(from), toDate: dhakaDateKey(todayStart), timezone: 'Asia/Dhaka' },
    topSelling,
    deadStock,
    categories,
    trend,
    segments,
    margins,
  });
}
