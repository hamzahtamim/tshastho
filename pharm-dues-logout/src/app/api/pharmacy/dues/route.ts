import { NextResponse } from "next/server";
import { requireRole } from '@/lib/auth/guards';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;

  try {
        const user = await prisma.user.findFirst({ where: { email: auth.user.email }});
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    let pharmacy = null;
    if (user.parentPharmacyId) {
      pharmacy = await prisma.pharmacy.findFirst({ where: { id: user.parentPharmacyId } });
    }
    if (!pharmacy) {
      pharmacy = await prisma.pharmacy.findFirst({ where: { userId: user.id } });
    }
    if (!pharmacy) return NextResponse.json({ message: "Pharmacy not found" }, { status: 404 });

    const dues = await prisma.due.findMany({
      where: { pharmacyId: pharmacy.id },
      orderBy: { createdAt: "desc" },
    });

    const dueTotal = dues.filter(d => d.status !== "PAID")
      .reduce((sum, d) => sum + parseFloat(d.amount.toString()) - parseFloat(d.paidAmount.toString()), 0);
    const purchases = await prisma.purchaseOrder.findMany({
      where: { pharmacyId: pharmacy.id },
      select: { id: true, purchaseNumber: true, totalAmount: true, dueAmount: true, paidAmount: true, status: true, createdAt: true, supplier: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }).catch(() => []);
    const dueOf=(p:any)=>Number(p.dueAmount||0)>0?Number(p.dueAmount):Math.max(0,Number(p.totalAmount||0)-Number(p.paidAmount||0));
    const purchaseDue = (purchases as any[]).reduce((s, p) => s + dueOf(p), 0);
    const purchaseDues = (purchases as any[]).filter((p) => dueOf(p) > 0).map((p) => ({ id: p.id, type: "PURCHASE", reference: p.purchaseNumber, supplierName: p.supplier?.name || "Unknown supplier", amount: Number(p.totalAmount || 0), paidAmount: Number(p.totalAmount || 0) - Number(p.dueAmount || 0), dueAmount: dueOf(p), status: p.status, createdAt: p.createdAt }));
    return NextResponse.json({ dues: [...dues, ...purchaseDues], purchaseDues, totalUnpaid: dueTotal + purchaseDue, customerDue: dueTotal, purchaseDue }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ message: "Error", error: String(error) }, { status: 500 });
  }
}

export async function POST_PAYMENT(req: Request) {
  return NextResponse.json({ message: "Use /api/pharmacy/dues/pay" }, { status: 400 });
}
