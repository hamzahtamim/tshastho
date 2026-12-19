import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { rangeOf, n, r2 } from "@/lib/diagnostic/accounts";
import { normalizeMethod, methodLabel } from "@/lib/diagnostic/hisab";

export async function GET(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const sp = new URL(req.url).searchParams;
  const R = rangeOf(sp.get("from"), sp.get("to"));
  const kind = sp.get("kind") || "income";
  const method = sp.get("method") ? normalizeMethod(sp.get("method")) : null;
  const category = sp.get("category");
  let all: any[] = [];

  if (kind === "income" || kind === "refund") {
    const rows = await prisma.diagnosticOrderPayment.findMany({
      where: { createdAt: { gte: R.gte, lte: R.lte }, order: { diagnosticId: did }, isRefund: kind === "refund", ...(method ? { method: method as any } : {}) },
      orderBy: { createdAt: "desc" },
      take: 2000,
      select: { id: true, amount: true, method: true, createdAt: true, reference: true, note: true, receivedById: true, order: { select: { orderNo: true, patient: { select: { name: true } } } } },
    });
    all = rows.map((r) => ({
      id: r.id, date: r.createdAt, amount: Math.abs(n(r.amount)), method: String(r.method),
      methodLabel: methodLabel(r.method), title: "Memo " + r.order.orderNo + " · " + (r.order.patient?.name || "-"),
      sub: [r.reference, r.note].filter(Boolean).join(" · "), by: r.receivedById,
    }));
  } else if (kind === "expense") {
    const rows = await prisma.diagnosticExpense.findMany({
      where: { diagnosticId: did, date: { gte: R.gte, lte: R.lte }, voidedAt: null, ...(category ? { category } : {}), ...(method ? { method } : {}) },
      orderBy: { date: "desc" },
      take: 2000,
    });
    all = rows.map((r) => ({ id: r.id, date: r.date, amount: n(r.amount), method: r.method, title: r.category, sub: r.note || "", by: r.createdBy }));
  } else {
    const rows = await prisma.diagnosticCommissionPayout.findMany({
      where: { diagnosticId: did, paidAt: { gte: R.gte, lte: R.lte }, voidedAt: null },
      orderBy: { paidAt: "desc" },
      take: 2000,
      include: { referrer: { select: { name: true } } },
    });
    all = rows.map((r) => ({ id: r.id, date: r.paidAt, amount: n(r.amount), method: r.method, title: "Payout · " + r.referrer.name, sub: [r.reference, r.note].filter(Boolean).join(" · "), by: r.createdBy }));
  }

  const ids = [...new Set(all.map((x) => x.by).filter(Boolean))] as string[];
  const us = ids.length ? await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }) : [];
  const un = new Map(us.map((u) => [u.id, u.name]));
  const total = r2(all.reduce((s, x) => s + x.amount, 0));
  return NextResponse.json({
    rows: all.slice(0, 300).map((x) => ({ ...x, by: un.get(x.by) || "" })),
    total,
    count: all.length,
  });
}
