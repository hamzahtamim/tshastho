import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { z } from 'zod';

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
  const pharmacyId = await getPharmacyId(auth.user!);
  if (!pharmacyId) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Pharmacy not found', 404);

  // Same definition as Medicines/Inventory/Dashboard: low = 0 < stock <= alert level.
  // Zero-stock catalogue rows are out-of-stock, not "low stock" (was 100 vs 0).
  const rows = await prisma.$queryRawUnsafe<any[]>(
    `SELECT id, name, brand, stock, COALESCE("lowStockAlert",10) AS alert FROM "Medicine"
     WHERE "pharmacyId" = $1 AND "isActive" = true AND stock > 0 AND stock <= COALESCE("lowStockAlert",10)
     ORDER BY stock ASC LIMIT 100`, pharmacyId).catch(() => []);
  const [outOfStock, lowCount] = await Promise.all([
    prisma.medicine.count({ where: { pharmacyId, isActive: true, stock: 0 } }).catch(() => 0),
    prisma.$queryRawUnsafe<any[]>(`SELECT COUNT(*)::int AS c FROM "Medicine" WHERE "pharmacyId"=$1 AND "isActive"=true AND stock>0 AND stock<=COALESCE("lowStockAlert",10)`, pharmacyId).then((x) => x[0]?.c || 0).catch(() => rows.length),
  ]);
  const alerts = rows.map((m: any) => ({ id: `low-${m.id}`, medicineId: m.id, currentStock: m.stock,
    reorderLevel: Number(m.alert || 10), suggestedQty: Math.max(50, Number(m.alert || 10) * 5),
    status: 'PENDING', medicine: { id: m.id, name: m.name, brand: m.brand } }));
  return NextResponse.json({ success: true, alerts, summary: { lowStock: lowCount, outOfStock,
    definition: 'Low stock = stock above 0 and at/below alert level; zero stock counted separately as out of stock' } });
}

const updateSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['PENDING', 'ORDERED', 'RECEIVED', 'CANCELLED']),
  notes: z.string().optional(),
});

export async function POST(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const data = updateSchema.parse(body);

    const update: any = { status: data.status, notes: data.notes || null };
    if (data.status === 'ORDERED') update.orderedAt = new Date();
    if (data.status === 'RECEIVED') update.resolvedAt = new Date();

    const alert = await prisma.stockAlert.update({ where: { id: data.id }, data: update });
    return NextResponse.json({ success: true, alert });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    }
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed', 500);
  }
}
