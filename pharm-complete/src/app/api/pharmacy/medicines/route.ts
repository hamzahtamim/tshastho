import { requireRole } from "@/lib/auth/guards";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;

  try {
    const body = await req.json().catch(() => ({}));
    const branchId = body.branchId;
    const page = body.page || 1;
    const limit = Math.min(Number(body.limit) || 20, 200);
    const search = body.search || "";

    // এক কোয়েরিতেই ফার্মেসি বের করা (সুপারফাস্ট)
    const pharmacy = await prisma.pharmacy.findFirst({
      where: {
        OR: [
          { userId: auth.user.id },
          { id: auth.user.parentPharmacyId || '' }
        ]
      }
    });
    if (!pharmacy) return NextResponse.json({ message: "Pharmacy not found" }, { status: 404 });

    const whereClause = {
      pharmacyId: pharmacy.id,
      ...(search ? {
        OR: [
          { name: { startsWith: search, mode: 'insensitive' as const } },
          { brand: { startsWith: search, mode: 'insensitive' as const } },
          { genericName: { startsWith: search, mode: 'insensitive' as const } }
        ]
      } : {})
    };

    const [medicines, totalItems] = await Promise.all([
      prisma.medicine.findMany({
        where: whereClause,
        take: limit,
        skip: (page - 1) * limit,
        orderBy: { name: "asc" },
      }),
      prisma.medicine.count({ where: whereClause })
    ]);

    let mappedMedicines = medicines;

    if (branchId && medicines.length > 0) {
      const medicineIds = medicines.map(m => m.id);
      if (branchId === "ALL") {
        // Master Medicine.stock is the all-branch total; branch rows are a
        // breakdown. Overwriting with their sum zeroed real stock.
        mappedMedicines = medicines;
      } else {
        const branchStocks = await prisma.branchStock.findMany({
          where: { branchId: branchId, medicineId: { in: medicineIds } }
        });
        const stockMap = new Map(branchStocks.map(s => [s.medicineId, s.quantity || 0]));
        mappedMedicines = medicines.map(m => ({ ...m, stock: stockMap.get(m.id) || 0 }));
      }
    }

    const r2 = (v: any) => Math.round(Number(v || 0) * 100) / 100;
    mappedMedicines = mappedMedicines.map((m: any) => ({ ...m, sellingPrice: r2(m.sellingPrice), purchasePrice: r2(m.purchasePrice) }));
    return NextResponse.json({
      success: true,
      medicines: mappedMedicines,
      pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) }
    });

  } catch (error) {
    console.error("Medicines API error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const body = { page: Number(url.searchParams.get("page") || 1), limit: Math.min(Number(url.searchParams.get("limit") || 200), 500), search: url.searchParams.get("search") || "", branchId: url.searchParams.get("branchId") || undefined };
  return POST(new Request(req.url, { method: "POST", headers: req.headers, body: JSON.stringify(body) }));
}
