import { NextResponse } from "next/server";
import { requireRole } from '@/lib/auth/guards';
import { prisma } from '@/lib/prisma';

const r2 = (v: any) => Math.round(Number(v || 0) * 100) / 100;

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

    const rawDues = await prisma.due.findMany({
      where: { pharmacyId: pharmacy.id },
      orderBy: { createdAt: "desc" },
    });

    // Payment status is DERIVED from money, never trusted from the stored
    // status string: it lags behind payments made through the other path
    // (dues/pay did not touch Order, collect-cash historically overwrote
    // Due.amount with the remaining balance while paidAmount held the total
    // paid). A fully paid order therefore kept showing a PARTIAL/Due
    // warning. For order-linked dues the order total is the amount and the
    // larger of the two paid figures is the amount actually collected.
    const orderIds = (rawDues as any[]).map((d) => d.orderId).filter(Boolean);
    const orders = orderIds.length
      ? await (prisma as any).order.findMany({
          where: { id: { in: orderIds } },
          select: { id: true, finalAmount: true, paidAmount: true, dueAmount: true },
        }).catch(() => [])
      : [];
    const orderById = new Map((orders as any[]).map((o) => [o.id, o]));
    const dues = (rawDues as any[]).map((d) => {
      const o = d.orderId ? orderById.get(d.orderId) : null;
      const amount = r2(o && o.finalAmount != null ? o.finalAmount : d.amount);
      const paidAmount = r2(Math.max(Number(d.paidAmount || 0), o ? Number(o.paidAmount || 0) : 0));
      const remaining = r2(Math.max(0, amount - paidAmount));
      const status = remaining <= 0 ? "PAID" : paidAmount > 0 ? "PARTIAL" : "UNPAID";
      return { ...d, amount, paidAmount, remaining, dueAmount: remaining, status };
    });
    const dueTotal = r2(dues.reduce((sum, d) => sum + d.remaining, 0));

    const purchases = await prisma.purchaseOrder.findMany({
      where: { pharmacyId: pharmacy.id },
      select: { id: true, purchaseNumber: true, totalAmount: true, dueAmount: true, paidAmount: true, status: true, createdAt: true, supplier: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }).catch(() => []);
    // dueAmount is set to totalAmount at PO creation, so dueAmount = 0 means
    // paid/cleared, not "missing". The old fallback (dueAmount > 0 ? dueAmount
    // : total - paid) resurrected fully paid POs as a full due whenever the
    // payment was recorded by clearing dueAmount, and ignored paidAmount
    // whenever a stale dueAmount survived. Take the smaller of the two
    // remaining figures so either recording path settles the PO.
    const dueOf = (p: any) => {
      const byPaid = Math.max(0, Number(p.totalAmount || 0) - Number(p.paidAmount || 0));
      const byDue = p.dueAmount == null ? byPaid : Math.max(0, Number(p.dueAmount));
      return r2(Math.min(byPaid, byDue));
    };
    // A DRAFT PO was never ordered: not a payable. Show it labelled, excluded from totals.
    const payable = (purchases as any[]).filter((p) => ['ORDERED','PARTIAL','RECEIVED'].includes(p.status));
    const drafts = (purchases as any[]).filter((p) => p.status === 'DRAFT');
    const purchaseDue = r2(payable.reduce((s, p) => s + dueOf(p), 0));
    const draftAmount = r2(drafts.reduce((s, p) => s + dueOf(p), 0));
    // PO status (ORDERED/PARTIAL/RECEIVED) is the receiving workflow —
    // PARTIAL means partially RECEIVED, not partially paid. Keep it in
    // poStatus and expose a derived payment status, so a paid PO never
    // renders with a Partial/Due payment warning.
    const mapPo = (p: any, draft = false) => {
      const remaining = dueOf(p);
      const amount = r2(p.totalAmount);
      const paidAmount = r2(amount - remaining);
      const status = remaining <= 0 ? "PAID" : paidAmount > 0 ? "PARTIAL" : "UNPAID";
      return { id: p.id, type: "PURCHASE", reference: p.purchaseNumber, supplierName: p.supplier?.name || "Unknown supplier", amount, paidAmount, remaining, dueAmount: remaining, status, poStatus: p.status, isDraft: draft, label: draft ? 'Draft PO — not ordered yet, not payable' : 'Supplier purchase due', createdAt: p.createdAt };
    };
    const purchaseDues = payable.filter((p) => dueOf(p) > 0).map((p) => mapPo(p));
    const draftDues = drafts.filter((p) => dueOf(p) > 0).map((p) => mapPo(p, true));
    // Paid POs stay in the list with a PAID status (Paid tab), no warning.
    return NextResponse.json({ dues: [...dues, ...payable.map((p) => mapPo(p))], purchaseDues, draftDues, draftAmount, totalUnpaid: r2(dueTotal + purchaseDue), customerDue: dueTotal, purchaseDue }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ message: "Error", error: String(error) }, { status: 500 });
  }
}

export async function POST_PAYMENT(req: Request) {
  return NextResponse.json({ message: "Use /api/pharmacy/dues/pay" }, { status: 400 });
}
