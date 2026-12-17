import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';

export async function POST(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;

  try {
    const user = await prisma.user.findUnique({ where: { id: auth.user.id } });
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    let pharmacy = null;
    if (user.parentPharmacyId) pharmacy = await prisma.pharmacy.findFirst({ where: { id: user.parentPharmacyId } });
    else pharmacy = await prisma.pharmacy.findFirst({ where: { userId: user.id } });
    if (!pharmacy) return NextResponse.json({ message: "Pharmacy not found" }, { status: 404 });

    const body = await req.json().catch(() => ({}));
    const page = body.page || 1;
    const limit = Math.min(Number(body.limit) || 20, 200);
    const search = body.search || '';

    const whereClause: any = {
      pharmacyId: pharmacy.id,
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {})
    };

    const [medicines, totalItems] = await Promise.all([
      prisma.medicine.findMany({
        where: whereClause,
        take: limit,
        skip: (page - 1) * limit,
        orderBy: { name: 'asc' }
      }),
      prisma.medicine.count({ where: whereClause })
    ]);

    const agg = await prisma.$queryRawUnsafe<any[]>(`
      SELECT COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE stock = 0)::int AS out_of_stock,
        COUNT(*) FILTER (WHERE stock > 0 AND stock <= COALESCE("lowStockAlert",10))::int AS low_stock,
        COALESCE(SUM(stock * "sellingPrice"),0) AS stock_value,
        COALESCE(SUM(stock * "purchasePrice"),0) AS stock_cost,
        COUNT(*) FILTER (WHERE stock > 0 AND "expiryDate" < NOW())::int AS expired,
        COUNT(*) FILTER (WHERE stock > 0 AND "expiryDate" >= NOW() AND "expiryDate" < NOW() + INTERVAL '30 days')::int AS expiring_soon,
        COUNT(*) FILTER (WHERE stock > 0 AND "expiryDate" >= NOW() + INTERVAL '30 days' AND "expiryDate" < NOW() + INTERVAL '90 days')::int AS expiring_warning
      FROM "Medicine" WHERE "pharmacyId" = $1`, pharmacy.id).catch(() => [{}]);
    const g = agg[0] || {};
    const r2 = (v: any) => Math.round(Number(v || 0) * 100) / 100;
    const stats = { totalItems: Number(g.total || 0), lowStock: Number(g.low_stock || 0), outOfStock: Number(g.out_of_stock || 0),
      totalStockValue: r2(g.stock_value), totalStockCost: r2(g.stock_cost), expired: Number(g.expired || 0),
      expiringSoon: Number(g.expiring_soon || 0), expiringWarning: Number(g.expiring_warning || 0),
      safe: Math.max(0, Number(g.total || 0) - Number(g.out_of_stock || 0) - Number(g.low_stock || 0) - Number(g.expired || 0)) };
    const rounded = medicines.map((m: any) => ({ ...m, sellingPrice: r2(m.sellingPrice), purchasePrice: r2(m.purchasePrice) }));

    return NextResponse.json({
      success: true,
      medicines: rounded,
      stats,
      pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) }
    });

  } catch (error) {
    console.error("Inventory API error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
