import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { derivedLedgerEntries, summariseEntries, pharmacyIdForUser, BALANCE_LABEL, round2 } from '@/lib/pharmacy/derived';
import { errorResponse, ErrorCodes } from '@/lib/errors';

export async function GET(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const pharmacyId = await pharmacyIdForUser(auth.user!);
  if (!pharmacyId) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Pharmacy not found', 404);
  const url = new URL(req.url);
  const from = url.searchParams.get('from');
  const to = url.searchParams.get('to');
  const limit = Math.min(Number(url.searchParams.get('limit') || 200), 500);
  const fromDate = from ? new Date(from) : new Date(Date.now() - 365 * 86400000);
  const toDate = to ? new Date(to) : new Date();
  const [real, derivedAll] = await Promise.all([
    prisma.pharmacyLedger.findMany({ where: { pharmacyId, createdAt: { gte: fromDate, lte: toDate } },
      orderBy: { createdAt: 'desc' }, take: limit,
      include: { createdBy: { select: { id: true, name: true } } } }).catch(() => []),
    derivedLedgerEntries(pharmacyId),
  ]);
  // Sales were never posted to PharmacyLedger; derive them. Skip any derived
  // entry already posted for real (same reference) to avoid double counting.
  const posted = new Set((real as any[]).map((e) => `${e.referenceType}:${e.referenceId}`));
  const derived = derivedAll.filter((e) => e.createdAt >= fromDate && e.createdAt <= toDate && !posted.has(`${e.referenceType}:${e.referenceId}`));
  const entries = [...derived, ...(real as any[])]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, limit);
  const balance = derivedAll.length ? derivedAll[derivedAll.length - 1].balance : 0;
  return NextResponse.json({ success: true, entries, summary: summariseEntries(entries), balance: round2(balance),
    balanceLabel: BALANCE_LABEL, range: { from: fromDate, to: toDate } });
}
