import { dhakaToday } from '@/lib/tz';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { derivedLedgerEntries, summariseEntries, BALANCE_LABEL, round2 } from '@/lib/pharmacy/derived';
import { errorResponse, ErrorCodes } from '@/lib/errors';

export async function GET() {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const user = auth.user!;

  let pharmacyId = user.parentPharmacyId;
  if (user.role === 'PHARMACY_OWNER') {
    const p = await prisma.pharmacy.findFirst({ where: { userId: user.id } });
    pharmacyId = p?.id || null;
  }
  if (!pharmacyId) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Pharmacy not found', 404);

  const { start: today, monthStart } = dhakaToday();

  const [
    todayOrders, todayPos,
    monthOrders, monthPos,
    todayExpenses, monthExpenses,
    monthPurchases,
    balance,
    pendingSettlements,
    recentClosings,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: { pharmacyId, createdAt: { gte: today } },
      _sum: { finalAmount: true, netProfit: true, platformFee: true }, _count: { _all: true },
    }),
    prisma.posSale.aggregate({
      where: { pharmacyId, createdAt: { gte: today } },
      _sum: { totalAmount: true, profit: true }, _count: { _all: true },
    }),
    prisma.order.aggregate({
      where: { pharmacyId, createdAt: { gte: monthStart } },
      _sum: { finalAmount: true, netProfit: true, platformFee: true }, _count: { _all: true },
    }),
    prisma.posSale.aggregate({
      where: { pharmacyId, createdAt: { gte: monthStart } },
      _sum: { totalAmount: true, profit: true }, _count: { _all: true },
    }),
    prisma.pharmacyExpense.aggregate({
      where: { pharmacyId, expenseDate: { gte: today }, status: 'APPROVED' },
      _sum: { amount: true },
    }),
    prisma.pharmacyExpense.aggregate({
      where: { pharmacyId, expenseDate: { gte: monthStart }, status: 'APPROVED' },
      _sum: { amount: true },
    }),
    prisma.purchaseOrder.aggregate({
      where: { pharmacyId, receivedDate: { gte: monthStart } },
      _sum: { totalAmount: true },
    }),
    derivedLedgerEntries(pharmacyId),
    prisma.settlementRequest.aggregate({
      where: { pharmacyId, status: { in: ['REQUESTED', 'APPROVED', 'PROCESSING'] } },
      _sum: { netPayable: true }, _count: { _all: true },
    }),
    prisma.dailyClosing.findMany({
      where: { pharmacyId },
      orderBy: { closingDate: 'desc' },
      take: 5,
    }),
  ]);

  const todaySales = Number(todayOrders._sum.finalAmount || 0) + Number(todayPos._sum.totalAmount || 0);
  const monthSales = Number(monthOrders._sum.finalAmount || 0) + Number(monthPos._sum.totalAmount || 0);
  const monthProfit = Number(monthPos._sum.profit || 0) + Number((monthOrders._sum as any).netProfit || 0);
  const monthPlatformFee = Number((monthOrders._sum as any).platformFee || 0);
  const derivedSum = summariseEntries(balance as any[]);
  const grossAllTime = round2((derivedSum.byType.SALE?.credit || 0) + (derivedSum.byType.POS_SALE?.credit || 0));
  const commissionAllTime = round2(derivedSum.byType.ADJUSTMENT?.debit || 0);
  const derivedBalance = (balance as any[]).length ? (balance as any[])[(balance as any[]).length - 1].balance : 0;

  return NextResponse.json({
    success: true,
    today: {
      sales: todaySales,
      orderCount: todayOrders._count._all,
      posCount: todayPos._count._all,
      expenses: Number(todayExpenses._sum.amount || 0),
      net: todaySales - Number(todayExpenses._sum.amount || 0),
    },
    month: {
      sales: monthSales,
      orderCount: monthOrders._count._all,
      posCount: monthPos._count._all,
      posProfit: Number(monthPos._sum.profit || 0), orderProfit: Number((monthOrders._sum as any).netProfit || 0), platformFee: monthPlatformFee, profit: monthProfit, net: monthSales - Number(monthExpenses._sum.amount || 0),
      expenses: Number(monthExpenses._sum.amount || 0),
      purchases: Number(monthPurchases._sum.totalAmount || 0),
    },
    balance: derivedBalance, balanceLabel: BALANCE_LABEL, grossSalesAllTime: grossAllTime, commissionAllTime, ledgerBalance: derivedBalance,
    pendingSettlements: {
      count: pendingSettlements._count._all,
      total: Number(pendingSettlements._sum.netPayable || 0),
    },
    recentClosings,
  });
}
