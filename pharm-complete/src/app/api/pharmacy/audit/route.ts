import { dhakaDayStart, dhakaDayEnd } from '@/lib/tz';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';

async function getPharmacyId(user: any) {
  if (user.role === 'PHARMACY_OWNER') {
    const p = await prisma.pharmacy.findFirst({ where: { userId: user.id } });
    return p?.id || null;
  }
  return user.parentPharmacyId;
}

export async function GET(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const pharmacyId = await getPharmacyId(user);
  if (!pharmacyId) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Pharmacy not found', 404);

  const url = new URL(req.url);
  const from = url.searchParams.get('from');
  const to = url.searchParams.get('to');
  const action = url.searchParams.get('action');
  const userId = url.searchParams.get('userId');
  const severity = url.searchParams.get('severity');

  const where: any = { pharmacyId };
  if (action) where.action = action;
  if (userId) where.userId = userId;
  if (severity) where.severity = severity;
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = dhakaDayStart(from);
    if (to) {
      where.createdAt.lte = dhakaDayEnd(to);
    }
  }

  const logs = await prisma.pharmacyAuditLog.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 500,
    include: { user: { select: { id: true, name: true, email: true, staffRole: true } } },
  });

  let merged: any[] = logs as any[];
  if (!action && !userId) {
    const range: any = {}; if (where.createdAt?.gte) range.gte = where.createdAt.gte; if (where.createdAt?.lte) range.lte = where.createdAt.lte;
    const dw = Object.keys(range).length ? { createdAt: range } : {};
    const [orders, pos, purchases, movements] = await Promise.all([
      prisma.order.findMany({ where: { pharmacyId, ...dw }, select: { id: true, orderNumber: true, finalAmount: true, status: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 100 }).catch(() => []),
      (prisma as any).posSale.findMany({ where: { pharmacyId, ...dw }, select: { id: true, saleNumber: true, totalAmount: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 100 }).catch(() => []),
      prisma.purchaseOrder.findMany({ where: { pharmacyId, ...dw }, select: { id: true, purchaseNumber: true, totalAmount: true, status: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 100 }).catch(() => []),
      prisma.stockMovement.findMany({ where: { pharmacyId, ...dw }, select: { id: true, type: true, quantity: true, reason: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 100 }).catch(() => []),
    ]);
    const derived = [
      ...(orders as any[]).map((o) => ({ id: `audit-order-${o.id}`, action: 'CREATE_SALE', resource: 'Order', resourceId: o.id, severity: 'INFO', createdAt: o.createdAt, user: null, details: { orderNumber: o.orderNumber, amount: Number(o.finalAmount), status: o.status, derived: true } })),
      ...(pos as any[]).map((o) => ({ id: `audit-pos-${o.id}`, action: 'CREATE_SALE', resource: 'PosSale', resourceId: o.id, severity: 'INFO', createdAt: o.createdAt, user: null, details: { saleNumber: o.saleNumber, amount: Number(o.totalAmount), derived: true } })),
      ...(purchases as any[]).map((o) => ({ id: `audit-po-${o.id}`, action: o.status === 'RECEIVED' ? 'RECEIVE_PURCHASE' : 'CREATE_PURCHASE', resource: 'PurchaseOrder', resourceId: o.id, severity: 'INFO', createdAt: o.createdAt, user: null, details: { purchaseNumber: o.purchaseNumber, amount: Number(o.totalAmount), status: o.status, derived: true } })),
      ...(movements as any[]).map((o) => ({ id: `audit-stock-${o.id}`, action: 'STOCK_ADJUSTMENT', resource: 'StockMovement', resourceId: o.id, severity: 'INFO', createdAt: o.createdAt, user: null, details: { type: o.type, quantity: o.quantity, reason: o.reason, derived: true } })),
    ];
    merged = [...derived, ...merged].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 500);
  }
  return NextResponse.json({ success: true, logs: merged });
}
