import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";

const STATUSES = ["PENDING", "SAMPLE_COLLECTED", "RESULT_ENTERED", "VERIFIED", "APPROVED"];

export async function GET(req: Request) {
  const c = await diagCtx(false, ["lab.enter", "lab.verify", "sample.collect"]);
  if (c.error) return c.error;
  const diagnosticId = c.diagnostic.id;
  const sp = new URL(req.url).searchParams;
  const status = sp.get("status") || "PENDING";
  const q = (sp.get("q") || "").trim();
  if (!STATUSES.includes(status)) return NextResponse.json({ message: "Invalid status" }, { status: 400 });

  const orderWhere: any = { diagnosticId, status: { not: "CANCELLED" } };
  if (q) {
    orderWhere.OR = [
      { orderNo: { contains: q, mode: "insensitive" } },
      { patient: { name: { contains: q, mode: "insensitive" } } },
      { patient: { phone: { contains: q } } },
    ];
  }

  const now = new Date();
  const openWhere: any = { status: { in: ["PENDING", "SAMPLE_COLLECTED", "RESULT_ENTERED"] }, order: { diagnosticId, status: { not: "CANCELLED" } } };
  const [items, grouped, overdue, dueSoon] = await Promise.all([
    prisma.diagnosticOrderItem.findMany({ relationLoadStrategy: "join",
      where: { status: status as any, order: orderWhere },
      orderBy: { promisedAt: "asc" },
      take: 200,
      include: {
        order: {
          select: {
            id: true, orderNo: true, createdAt: true,
            patient: { select: { name: true, phone: true, patientNo: true, age: true, ageUnit: true, gender: true } }, // phone: page now searches the cached tab client-side
          },
        },
        test: {
          select: { sampleType: true, fastingRequired: true, resultTemplate: true, departmentId: true, department: { select: { name: true } } },
        },
      },
    }),
    prisma.diagnosticOrderItem.groupBy({
      by: ["status"],
      where: { order: { diagnosticId, status: { not: "CANCELLED" } } },
      _count: { _all: true },
    }),
    // Global promised-time alerts across every open step (the page KPI must not
    // shrink to whichever tab is open). Verified/approved items are never overdue.
    prisma.diagnosticOrderItem.count({ where: { ...openWhere, promisedAt: { lt: now } } }),
    prisma.diagnosticOrderItem.count({ where: { ...openWhere, promisedAt: { gte: now, lte: new Date(now.getTime() + 2 * 3600 * 1000) } } }),
  ]);

  const counts: Record<string, number> = {};
  for (const g of grouped) counts[g.status] = g._count._all;
  return NextResponse.json({ success: true, items, counts, alerts: { overdue, dueSoon } });
}
