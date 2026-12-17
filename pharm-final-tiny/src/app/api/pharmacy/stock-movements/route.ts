import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { recordStockMovement } from '@/lib/pharmacy/stock';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { z } from 'zod';

const createSchema = z.object({
  medicineId: z.string().min(1),
  type: z.enum(['PURCHASE', 'SALE', 'RETURN_IN', 'RETURN_OUT', 'ADJUSTMENT', 'DAMAGE', 'EXPIRED', 'OPENING']),
  quantity: z.coerce.number().int().positive(),
  batchId: z.string().optional(),
  reason: z.string().optional(),
});

export async function GET(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const user = auth.user!;

  let pharmacyId = user.parentPharmacyId;
  if (user.role === 'PHARMACY_OWNER') {
    const pharmacy = await prisma.pharmacy.findFirst({ where: { userId: user.id } });
    pharmacyId = pharmacy?.id || null;
  }
  if (!pharmacyId) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Pharmacy not found', 404);

  const url = new URL(req.url);
  const medicineId = url.searchParams.get('medicineId');
  const type = url.searchParams.get('type');
  const limit = Math.min(Number(url.searchParams.get('limit') || 50), 200);

  const where: any = { pharmacyId };
  if (medicineId) where.medicineId = medicineId;
  if (type) where.type = type;

  const movements = await prisma.stockMovement.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: {
      medicine: { select: { id: true, name: true, brand: true } },
      batch: { select: { id: true, batchNumber: true, expiryDate: true } },
      user: { select: { id: true, name: true } },
    },
  });

  let merged: any[] = movements as any[];
  if (!type || type === 'SALE') {
    const loggedRefs = new Set(merged.map((m: any) => m.referenceId).filter(Boolean));
    const [orderItems, posItems] = await Promise.all([
      (prisma as any).orderItem.findMany({ where: { order: { pharmacyId, status: { not: 'CANCELLED' } }, ...(medicineId ? { medicineId } : {}) },
        select: { id: true, medicineId: true, medicineName: true, quantity: true, order: { select: { id: true, orderNumber: true, createdAt: true } } },
        orderBy: { order: { createdAt: 'desc' } }, take: 200 }).catch(() => []),
      (prisma as any).posSaleItem.findMany({ where: { sale: { pharmacyId }, ...(medicineId ? { medicineId } : {}) },
        select: { id: true, medicineId: true, medicineName: true, quantity: true, sale: { select: { id: true, saleNumber: true, createdAt: true } } },
        orderBy: { sale: { createdAt: 'desc' } }, take: 200 }).catch(() => []),
    ]);
    const derived = [
      ...(orderItems as any[]).filter((i) => !loggedRefs.has(i.order?.id)).map((i) => ({ id: `derived-oi-${i.id}`, type: 'SALE',
        quantity: -Number(i.quantity || 0), reason: `Online order ${i.order?.orderNumber || ''} (derived)`, createdAt: i.order?.createdAt,
        medicine: { id: i.medicineId, name: i.medicineName || 'Medicine', brand: null }, batch: null, user: null, derived: true })),
      ...(posItems as any[]).filter((i) => !loggedRefs.has(i.sale?.id)).map((i) => ({ id: `derived-pos-${i.id}`, type: 'SALE',
        quantity: -Number(i.quantity || 0), reason: `POS sale ${i.sale?.saleNumber || ''} (derived)`, createdAt: i.sale?.createdAt,
        medicine: { id: i.medicineId, name: i.medicineName || 'Medicine', brand: null }, batch: null, user: null, derived: true })),
    ];
    merged=[...derived,...merged];
  }
  {
    // before/after for every type: walk newest->oldest per medicine from current stock.
    // Derived sale rows may carry a catalogue medicineId that is not the stocked
    // medicine row, so fall back to matching by first name token (e.g. Napa).
    const mergedIds = [...new Set(merged.map((m: any) => m.medicine?.id || m.medicineId).filter(Boolean))];
    const [byIdRows, stockedRows] = await Promise.all([
      mergedIds.length ? prisma.medicine.findMany({ where: { id: { in: mergedIds } },
        select: { id: true, name: true, stock: true } }).catch(() => []) : [],
      prisma.medicine.findMany({ where: { pharmacyId, isActive: true, stock: { gt: 0 } },
        select: { id: true, name: true, stock: true }, take: 500 }).catch(() => []),
    ]);
    const stocked = [...(byIdRows as any[]), ...(stockedRows as any[])];
    const token = (n: any) => String(n || '').toLowerCase().split(/[^a-z]/)[0];
    const running = new Map<string, number>();
    const byToken = new Map<string, string>();
    for (const m of stocked as any[]) {
      running.set(m.id, Number(m.stock || 0));
      const t = token(m.name); if (t && !byToken.has(t)) byToken.set(t, m.id);
    }
    const keyOf = (m: any) => {
      const id = m.medicine?.id || m.medicineId;
      if (id && running.has(id)) return id;
      const t = token(m.medicine?.name || m.medicineName);
      if (t && byToken.has(t)) return byToken.get(t)!;
      return id || t || m.id;
    };
    merged.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    for (const m of merged) {
      const k = keyOf(m);
      if (!running.has(k)) running.set(k, 0); // unknown current stock: chain ends at 0
      const after = running.get(k)!;
      m.newStock = after;
      m.previousStock = after - Number(m.quantity || 0);
      running.set(k, m.previousStock);
    }
    merged = merged.slice(0, limit);
  }
  return NextResponse.json({ success: true, movements: merged });
}

export async function POST(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const user = auth.user!;

  try {
    const body = await req.json();
    const data = createSchema.parse(body);

    let pharmacyId = user.parentPharmacyId;
    if (user.role === 'PHARMACY_OWNER') {
      const pharmacy = await prisma.pharmacy.findFirst({ where: { userId: user.id } });
      pharmacyId = pharmacy?.id || null;
    }
    if (!pharmacyId) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Pharmacy not found', 404);

    const movement = await recordStockMovement({
      pharmacyId,
      medicineId: data.medicineId,
      type: data.type,
      quantity: data.quantity,
      batchId: data.batchId,
      reason: data.reason,
      userId: user.id,
    });

    return NextResponse.json({ success: true, movement }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    }
    console.error('[STOCK_MOVEMENT]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, error.message || 'Failed to record movement', 500);
  }
}
