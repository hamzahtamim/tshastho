import { NextResponse } from "next/server";
import { requireRole } from '@/lib/auth/guards';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;

  try {
    const { dueId, amount } = await req.json();

    const due = await prisma.due.findUnique({ where: { id: dueId } });
    if (!due) return NextResponse.json({ message: "Due not found" }, { status: 404 });

    const pay = Math.round(parseFloat(amount) * 100) / 100;
    if (!Number.isFinite(pay) || pay <= 0) {
      return NextResponse.json({ message: "A valid payment amount is required" }, { status: 400 });
    }
    // Linked order is the source of truth for the total (collect-cash may
    // have overwritten Due.amount with the remaining balance on old rows).
    const order: any = (due as any).orderId
      ? await (prisma as any).order.findUnique({ where: { id: (due as any).orderId } }).catch(() => null)
      : null;
    const totalAmount = Math.round(Number(order?.finalAmount ?? due.amount) * 100) / 100;
    const alreadyPaid = Math.max(parseFloat(due.paidAmount.toString()), Number(order?.paidAmount || 0));
    const remaining = Math.max(0, Math.round((totalAmount - alreadyPaid) * 100) / 100);
    if (remaining <= 0) {
      return NextResponse.json({ message: "This due is already fully paid" }, { status: 400 });
    }
    if (pay > remaining + 0.009) {
      return NextResponse.json({ message: `Amount is more than the due (৳${remaining.toFixed(2)})` }, { status: 400 });
    }
    const newPaid = Math.round((alreadyPaid + pay) * 100) / 100;
    const newRemaining = Math.max(0, Math.round((totalAmount - newPaid) * 100) / 100);

    const updated = await prisma.due.update({
      where: { id: dueId },
      data: {
        amount: totalAmount,
        paidAmount: newPaid,
        status: newRemaining === 0 ? "PAID" : "PARTIAL",
      },
    });
    // Keep the order in sync so it stops showing as due/partial everywhere.
    if (order) {
      await (prisma as any).order.update({
        where: { id: order.id },
        data: { paidAmount: newPaid, dueAmount: newRemaining, isPaid: newRemaining === 0, isDue: newRemaining > 0 },
      }).catch(() => null);
    }

    return NextResponse.json({ message: "Payment recorded ✅", due: updated }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ message: "Error", error: String(error) }, { status: 500 });
  }
}
