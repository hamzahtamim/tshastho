import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";
import { getPharmacyId } from "@/lib/pharmacy-scope";

class UserError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function POST(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;

  try {
    const me: any = auth.user;
    const body = await req.json().catch(() => ({}));
    const orderId = String(body.orderId || "");
    const amount = Math.round(Number(body.amount) * 100) / 100;
    if (!orderId || !Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ message: "A valid order and amount are required" }, { status: 400 });
    }
    const myPharmacyId = me.role === "SUPER_ADMIN" ? null : await getPharmacyId(me.id, me.parentPharmacyId);

    const order: any = await prisma.$transaction(async (tx: any) => {
      const found = await tx.order.findUnique({ where: { id: orderId }, select: { id: true, pharmacyId: true, dueAmount: true } });
      if (!found || (myPharmacyId && found.pharmacyId !== myPharmacyId)) throw new UserError("Order not found", 404);

      const job = await tx.deliveryJob.findUnique({ where: { orderId }, select: { mode: true, status: true } });
      if (job && job.mode === "TSHASTHO" && !["FAILED", "CANCELLED"].includes(job.status)) {
        throw new UserError("Cash for this order is handled by Tshastho delivery");
      }
      if (amount > Number(found.dueAmount) + 0.009) {
        throw new UserError(`Amount is more than the due (৳${Number(found.dueAmount).toFixed(2)})`);
      }

      const moved = await tx.order.updateMany({
        where: { id: orderId, dueAmount: { gte: amount } },
        data: { paidAmount: { increment: amount }, dueAmount: { decrement: amount } },
      });
      if (moved.count !== 1) throw new UserError("Amount is more than the due");

      const fresh = await tx.order.findUnique({ where: { id: orderId } });
      const newDue = Math.max(0, Number(fresh.dueAmount));
      await tx.order.update({ where: { id: orderId }, data: { isPaid: newDue === 0, isDue: newDue > 0 } });
      await tx.due.updateMany({
        where: { orderId },
        // amount stays the order total: dues/pay and the dues page compute
        // remaining = amount - paidAmount. Writing amount = newDue here
        // double-subtracted every partial collection.
        data: { paidAmount: Number(fresh.paidAmount), amount: Number(fresh.finalAmount ?? (Number(fresh.paidAmount) + newDue)), status: newDue === 0 ? "PAID" : "PARTIAL" },
      });
      return fresh;
    });

    // COLLECT_CASH_NOTIFY
    try {
      if (order.patientId) {
        const newDue = Number(order.dueAmount);
        await prisma.notification.create({
          data: {
            userId: order.patientId,
            title: newDue === 0 ? 'Payment Completed' : 'Payment Received',
            message: newDue === 0
              ? `${order.orderNumber}: ৳${amount.toFixed(2)} received. Your due is fully paid. Thank you!`
              : `${order.orderNumber}: ৳${amount.toFixed(2)} received. Remaining due ৳${newDue.toFixed(2)}.`,
            type: newDue === 0 ? 'completed' : 'confirmed',
            link: '/dashboard/orders',
          },
        });
      }
    } catch (e) { console.error('[COLLECT_CASH_NOTIFY]', e); }

    return NextResponse.json({ success: true, message: "Cash collected successfully!" });
  } catch (error: any) {
    if (error instanceof UserError) return NextResponse.json({ message: error.message }, { status: error.status });
    console.error("collect-cash error:", error);
    return NextResponse.json({ message: "Failed to collect cash" }, { status: 500 });
  }
}
