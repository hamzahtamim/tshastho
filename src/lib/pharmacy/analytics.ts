import { dhakaToday, dhakaDateKey } from '@/lib/tz';
import { prisma } from '@/lib/prisma';


const r2 = (v: any) => Math.round(Number(v || 0) * 100) / 100;
async function onlineItems(pharmacyId: string, from: Date, to: Date) {
  const items = await (prisma as any).orderItem.findMany({
    where: { order: { pharmacyId, status: { not: 'CANCELLED' }, createdAt: { gte: from, lte: to } } },
    select: { medicineId: true, medicineName: true, quantity: true, subtotal: true, unitPrice: true, order: { select: { totalCost: true, finalAmount: true } } },
    take: 5000,
  }).catch(() => []);
  return items as any[];
}
async function medicineMap(ids: string[]) {
  const meds = ids.length ? await prisma.medicine.findMany({ where: { id: { in: [...new Set(ids)] } },
    select: { id: true, name: true, brand: true, category: true, genericName: true, purchasePrice: true, sellingPrice: true } as any }).catch(() => []) : [];
  return new Map((meds as any[]).map((m) => [m.id, m]));
}

/**
 * Top selling medicines in date range.
 */
export async function getTopSelling(params: {
  pharmacyId: string;
  from: Date;
  to: Date;
  limit?: number;
}) {
  const sales = await prisma.posSaleItem.groupBy({
    by: ['medicineId'],
    where: {
      sale: {
        pharmacyId: params.pharmacyId,
        createdAt: { gte: params.from, lte: params.to },
      },
    },
    _sum: { quantity: true, subtotal: true },
    _count: { _all: true },
    orderBy: { _sum: { quantity: 'desc' } },
    take: params.limit || 20,
  });

  const medicineIds = sales.map((s) => s.medicineId);
  const medicines = await prisma.medicine.findMany({
    where: { id: { in: medicineIds } },
    select: { id: true, name: true, brand: true, category: true },
  });

  const byId = new Map<string, any>(sales.map((s) => [s.medicineId, {
    medicineId: s.medicineId, medicine: medicines.find((m) => m.id === s.medicineId),
    quantity: s._sum.quantity || 0, revenue: r2(s._sum.subtotal), saleCount: s._count._all }]));
  const online = await onlineItems(params.pharmacyId, params.from, params.to);
  const omap = await medicineMap(online.map((i) => i.medicineId).filter(Boolean));
  for (const i of online) {
    const key = i.medicineId || i.medicineName || 'unknown';
    if (!byId.has(key)) byId.set(key, { medicineId: key, medicine: omap.get(i.medicineId) || { name: i.medicineName || 'Medicine' }, quantity: 0, revenue: 0, saleCount: 0 });
    const e = byId.get(key); e.quantity += Number(i.quantity || 0); e.revenue = r2(e.revenue + Number(i.subtotal || 0)); e.saleCount++;
  }
  return [...byId.values()].sort((a, b) => b.quantity - a.quantity).slice(0, params.limit || 20);
}

/**
 * Dead stock — medicines with no sale in N days.
 */
export async function getDeadStock(params: {
  pharmacyId: string;
  days?: number;
  limit?: number;
}) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - (params.days || 90));

  const medicines = await prisma.medicine.findMany({
    where: {
      pharmacyId: params.pharmacyId,
      isActive: true,
      stock: { gt: 0 },
    },
    select: {
      id: true,
      name: true,
      brand: true,
      category: true,
      stock: true,
      purchasePrice: true,
      sellingPrice: true,
      createdAt: true,
    },
  });

  const soldIds = await prisma.posSaleItem.findMany({
    where: {
      sale: {
        pharmacyId: params.pharmacyId,
        createdAt: { gte: cutoff },
      },
    },
    select: { medicineId: true },
    distinct: ['medicineId'],
  });
  const soldSet = new Set(soldIds.map((s) => s.medicineId));
  const soldNames=new Set<string>(); (await onlineItems(params.pharmacyId, cutoff, new Date())).forEach((i)=>{ if(i.medicineId) soldSet.add(i.medicineId); if(i.medicineName) soldNames.add(String(i.medicineName).toLowerCase().split(' ')[0]); });

  const dead = medicines
    .filter((m) => !soldSet.has(m.id) && !soldNames.has(String(m.name||'').toLowerCase().split(' ')[0]))
    .map((m) => ({
      ...m,
      tiedCapital: r2((Number(m.purchasePrice)||Number((m as any).sellingPrice)||0) * m.stock),
      daysSinceCreated: Math.floor((Date.now() - m.createdAt.getTime()) / (1000 * 60 * 60 * 24)),
    }))
    .sort((a, b) => b.tiedCapital - a.tiedCapital)
    .slice(0, params.limit || 50);

  return dead;
}

/**
 * Category performance.
 */
export async function getCategoryPerformance(params: {
  pharmacyId: string;
  from: Date;
  to: Date;
}) {
  const sales = await prisma.posSaleItem.findMany({
    where: {
      sale: {
        pharmacyId: params.pharmacyId,
        createdAt: { gte: params.from, lte: params.to },
      },
    },
    include: {
      medicine: { select: { category: true, genericName: true, name: true } as any },
    },
  });

  const BRAND_GENERIC: Record<string, string> = { monas: 'Montelukast', atova: 'Atorvastatin', seclo: 'Esomeprazole', napa: 'Paracetamol', ace: 'Paracetamol', maxpro: 'Esomeprazole', pantonix: 'Pantoprazole', metfo: 'Metformin', amlodipine: 'Amlodipine', losartan: 'Losartan', azithro: 'Azithromycin', amoxil: 'Amoxicillin', cefix: 'Cefixime', ciprocin: 'Ciprofloxacin', flagyl: 'Metronidazole', doxiva: 'Doxycycline' };
  const categoryName = (c: any): string | null => {
    if (!c) return null;
    if (typeof c === 'string') return c;
    if (Array.isArray(c)) return c.length ? categoryName(c[0]) : null;
    return c.name || c.title || c.label || null;
  };
  const groupOf = (categoryRaw?: any, generic?: string | null, name?: string | null) => {
    const category = categoryName(categoryRaw);
    if (category && !/uncategor/i.test(category)) return { label: category, kind: 'Category' };
    if (generic) return { label: generic, kind: 'Generic (no category set)' };
    const first = String(name || '').toLowerCase().split(/[^a-z]/)[0];
    if (first && BRAND_GENERIC[first]) return { label: BRAND_GENERIC[first], kind: 'Generic (no category set)' };
    return { label: 'Uncategorized', kind: 'No category/generic set' };
  };
  const byCategory: Record<string, { qty: number; revenue: number; kind: string }> = {};
  for (const s of sales) {
    const g = groupOf((s.medicine as any)?.category, (s.medicine as any)?.genericName, (s.medicine as any)?.name);
    const cat = g.label;
    if (!byCategory[cat]) byCategory[cat] = { qty: 0, revenue: 0, kind: g.kind };
    byCategory[cat].qty += s.quantity;
    byCategory[cat].revenue += Number(s.subtotal);
  }

  const online = await onlineItems(params.pharmacyId, params.from, params.to);
  const omap = await medicineMap(online.map((i) => i.medicineId).filter(Boolean));
  for (const i of online) {
    const mm:any=omap.get(i.medicineId); const g = groupOf(mm?.category, mm?.genericName, mm?.name || i.medicineName); const cat = g.label;
    if (!byCategory[cat]) byCategory[cat] = { qty: 0, revenue: 0, kind: g.kind };
    byCategory[cat].qty += Number(i.quantity || 0); byCategory[cat].revenue = r2(byCategory[cat].revenue + Number(i.subtotal || 0));
  }
  return Object.entries(byCategory)
    .map(([category, data]) => ({ category, kind: data.kind, qty: data.qty, revenue: r2(data.revenue) }))
    .sort((a, b) => b.revenue - a.revenue);
}

/**
 * Daily sales trend.
 */
export async function getDailyTrend(params: {
  pharmacyId: string;
  days?: number;
}) {
  const days = params.days || 30;
  const start = new Date(dhakaToday().start.getTime() - (days - 1) * 86400000);

  const sales = await prisma.posSale.findMany({
    where: {
      pharmacyId: params.pharmacyId,
      createdAt: { gte: start },
    },
    select: { totalAmount: true, profit: true, createdAt: true },
  });

  const byDate: Record<string, { sales: number; profit: number; count: number }> = {};
  for (let i = 0; i < days; i++) {
    const key = dhakaDateKey(new Date(start.getTime() + i * 86400000));
    byDate[key] = { sales: 0, profit: 0, count: 0 };
  }

  for (const s of sales) {
    const key = dhakaDateKey(s.createdAt);
    if (byDate[key]) {
      byDate[key].sales += Number(s.totalAmount);
      byDate[key].profit += Number(s.profit);
      byDate[key].count += 1;
    }
  }
  const orders = await prisma.order.findMany({
    where: { pharmacyId: params.pharmacyId, createdAt: { gte: start }, status: { not: 'CANCELLED' } as any },
    select: { finalAmount: true, netProfit: true, createdAt: true },
  }).catch(() => []);
  for (const o of orders as any[]) {
    const key = dhakaDateKey(o.createdAt);
    if (byDate[key]) { byDate[key].sales += Number(o.finalAmount); byDate[key].profit += Number(o.netProfit); byDate[key].count += 1; }
  }

  return Object.entries(byDate).map(([date, data]) => ({ date, ...data }));
}

/**
 * Customer segmentation (RFM).
 */
export async function getCustomerSegmentation(pharmacyId: string) {
  const customers = await prisma.posCustomer.findMany({
    where: { pharmacyId },
    include: {
      sales: {
        select: { totalAmount: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  const now = Date.now();
  const segments: Record<string, number> = {
    VIP: 0,
    Regular: 0,
    Occasional: 0,
    Inactive: 0,
  };

  for (const c of customers) {
    const count = c.sales.length;
    if (count === 0) continue;

    const totalSpent = c.sales.reduce((s, x) => s + Number(x.totalAmount), 0);
    const daysSinceLast = Math.floor((now - c.sales[0].createdAt.getTime()) / (1000 * 60 * 60 * 24));

    if (daysSinceLast > 90) segments.Inactive++;
    else if (count >= 10 && totalSpent >= 5000) segments.VIP++;
    else if (count >= 5 || totalSpent >= 2000) segments.Regular++;
    else segments.Occasional++;
  }

  const orders = await prisma.order.findMany({ where: { pharmacyId, status: { not: 'CANCELLED' } as any },
    select: { patientId: true, finalAmount: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 2000 }).catch(() => []);
  const byPatient = new Map<string, any[]>();
  for (const o of orders as any[]) { if (!byPatient.has(o.patientId)) byPatient.set(o.patientId, []); byPatient.get(o.patientId)!.push(o); }
  for (const list of byPatient.values()) {
    const totalSpent = list.reduce((sum, o) => sum + Number(o.finalAmount || 0), 0);
    const days = Math.floor((now - new Date(list[0].createdAt).getTime()) / 86400000);
    if (days > 90) segments.Inactive++;
    else if (list.length >= 10 && totalSpent >= 5000) segments.VIP++;
    else if (list.length >= 3 || totalSpent >= 1000) segments.Regular++;
    else segments.Occasional++;
  }
  return segments;
}

/**
 * Profit margin analysis.
 */
export async function getProfitMargins(params: {
  pharmacyId: string;
  from: Date;
  to: Date;
  limit?: number;
}) {
  const items = await prisma.posSaleItem.findMany({
    where: {
      sale: {
        pharmacyId: params.pharmacyId,
        createdAt: { gte: params.from, lte: params.to },
      },
    },
    include: {
      medicine: { select: { name: true, brand: true, category: true } },
    },
  });

  const byMedicine: Record<string, { qty: number; revenue: number; cost: number; name: string }> = {};
  for (const i of items) {
    if (!byMedicine[i.medicineId]) {
      byMedicine[i.medicineId] = {
        qty: 0,
        revenue: 0,
        cost: 0,
        name: i.medicine?.name || 'Unknown',
      };
    }
    const entry = byMedicine[i.medicineId];
    entry.qty += i.quantity;
    entry.revenue += Number(i.subtotal);
    entry.cost += Number(i.purchasePrice) * i.quantity;
  }

  const online = await onlineItems(params.pharmacyId, params.from, params.to);
  const omap = await medicineMap(online.map((i) => i.medicineId).filter(Boolean));
  for (const i of online) {
    const key = i.medicineId || i.medicineName || 'unknown';
    if (!byMedicine[key]) byMedicine[key] = { qty: 0, revenue: 0, cost: 0, name: omap.get(i.medicineId)?.name || i.medicineName || 'Medicine' };
    const e = byMedicine[key];
    e.qty += Number(i.quantity || 0); e.revenue += Number(i.subtotal || 0);
    const oc=Number((i as any).order?.totalCost||0), of=Number((i as any).order?.finalAmount||0); e.cost += oc>0&&of>0 ? oc*(Number(i.subtotal||0)/of) : Number(omap.get(i.medicineId)?.purchasePrice||0)*Number(i.quantity||0);
  }
  return Object.entries(byMedicine)
    .map(([id, data]) => {
      const profit = data.revenue - data.cost;
      const margin = data.revenue > 0 ? (profit / data.revenue) * 100 : 0;
      return {
        medicineId: id,
        name: data.name,
        quantity: data.qty,
        revenue: r2(data.revenue),
        profit: r2(profit),
        margin,
      };
    })
    .sort((a, b) => b.margin - a.margin)
    .slice(0, params.limit || 20);
}
