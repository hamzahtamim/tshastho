import { dhakaDateKey } from '@/lib/tz';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { derivedLedgerEntries, summariseEntries, round2 } from '@/lib/pharmacy/derived';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { z } from 'zod';

function generateSettlementNumber(seq: number) {
  const key = dhakaDateKey(new Date()).replace(/-/g, '').slice(0, 6);
  return `SET-${key}-${String(seq).padStart(4, '0')}`;
}

const schema = z.object({
  periodStart: z.string(),
  periodEnd: z.string(),
  notes: z.string().optional(),
});

async function getPharmacyId(user: any) {
  if (user.role === 'PHARMACY_OWNER') {
    const p = await prisma.pharmacy.findFirst({ where: { userId: user.id } });
    return p?.id || null;
  }
  return user.parentPharmacyId;
}

export async function GET() {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const user = auth.user!;

  const pharmacyId = await getPharmacyId(user);
  if (!pharmacyId) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Pharmacy not found', 404);

  const [settlements, derived] = await Promise.all([
    prisma.settlementRequest.findMany({ where: { pharmacyId }, orderBy: { createdAt: 'desc' }, take: 50 }),
    derivedLedgerEntries(pharmacyId),
  ]);
  const sum = summariseEntries(derived);
  const gross = round2((sum.byType.SALE?.credit || 0) + (sum.byType.POS_SALE?.credit || 0));
  const commission = round2(sum.byType.ADJUSTMENT?.debit || 0);
  const already = round2(settlements.filter((x: any) => ['REQUESTED','APPROVED','PROCESSING','COMPLETED','PAID'].includes(x.status))
    .reduce((a: number, x: any) => a + Number(x.netPayable || 0), 0));
  const available = { grossSales: gross, commissionAmount: commission, alreadyRequested: already,
    availableForSettlement: Math.max(0, round2(gross - commission - already)),
    label: 'Available for settlement (collected sales − platform commission − already requested/paid)' };
  return NextResponse.json({ success: true, settlements, available });
}

export async function POST(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const user = auth.user!;

  try {
    const body = await req.json();
    const data = schema.parse(body);

    const pharmacyId = await getPharmacyId(user);
    if (!pharmacyId) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Pharmacy not found', 404);

    const periodStart = new Date(data.periodStart);
    const periodEnd = new Date(data.periodEnd);

    if (periodStart >= periodEnd) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Invalid period range', 400);
    }

    // Derive from orders/POS: sales were never posted to the ledger table.
    const summary = summariseEntries(await derivedLedgerEntries(pharmacyId, periodStart, periodEnd));
    const grossSales = round2((summary.byType.SALE?.credit || 0) + (summary.byType.POS_SALE?.credit || 0));
    // Actual platform fee charged on orders; fall back to setting / 5%.
    let commissionAmount = round2(summary.byType.ADJUSTMENT?.debit || 0);
    if (!commissionAmount && grossSales > 0) {
      const setting = await prisma.systemSetting.findUnique({ where: { key: 'platform_commission_percent' } }).catch(() => null);
      const rate = setting ? parseFloat(setting.value) : 5;
      commissionAmount = round2((grossSales * rate) / 100);
    }

    const netPayable = round2(grossSales - commissionAmount);

    // Count for sequence
    const count = await prisma.settlementRequest.count({ where: { pharmacyId } });
    const requestNumber = generateSettlementNumber(count + 1);

    const settlement = await prisma.settlementRequest.create({
      data: {
        requestNumber,
        pharmacyId,
        status: "REQUESTED",
        periodStart,
        periodEnd,
        grossSales,
        commissionAmount,
        refundAmount: 0,
        netPayable,
        requestedById: user.id,
        notes: data.notes || null,
      },
    });

    return NextResponse.json({ success: true, settlement, summary }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    }
    console.error('[SETTLEMENT]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed to create settlement', 500);
  }
}
