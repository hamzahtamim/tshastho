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
    const dueOf=(p:any)=>Math.round((Number(p.dueAmount||0)>0?Number(p.dueAmount):Math.max(0,Number(p.totalAmount||0)-Number(p.paidAmount||0)))*100)/100;
    // A DRAFT PO was never ordered: not a payable. Show it labelled, excluded from totals.
    const payable = (purchases as any[]).filter((p) => ['ORDERED','PARTIAL','RECEIVED'].includes(p.status));
    const drafts = (purchases as any[]).filter((p) => p.status === 'DRAFT');
    const purchaseDue = Math.round(payable.reduce((s, p) => s + dueOf(p), 0) * 100) / 100;
    const draftAmount = Math.round(drafts.reduce((s, p) => s + dueOf(p), 0) * 100) / 100;
    const mapPo = (p:any, draft=false) => ({ id: p.id, type: "PURCHASE", reference: p.purchaseNumber, supplierName: p.supplier?.name || "Unknown supplier", amount: Number(p.totalAmount || 0), paidAmount: Math.round((Number(p.totalAmount || 0) - dueOf(p))*100)/100, dueAmount: dueOf(p), status: p.status, isDraft: draft, label: draft ? 'Draft PO — not ordered yet, not payable' : 'Supplier purchase due', createdAt: p.createdAt });
    const purchaseDues = payable.filter((p) => dueOf(p) > 0).map((p) => mapPo(p));
    const draftDues = drafts.filter((p) => dueOf(p) > 0).map((p) => mapPo(p, true));
    return NextResponse.json({ dues: [...dues, ...purchaseDues], purchaseDues, draftDues, draftAmount, totalUnpaid: Math.round((dueTotal + purchaseDue)*100)/100, customerDue: dueTotal, purchaseDue }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ message: "Error", error: String(error) }, { status: 500 });
  }
}

export async function POST_PAYMENT(req: Request) {
  return NextResponse.json({ message: "Use /api/pharmacy/dues/pay" }, { status: 400 });
}
