import { prisma } from '@/lib/prisma';
function inferSchedule(med:any,name?:string){ if(med?.requiresPrescription) return 'PRESCRIPTION'; const t=`${med?.genericName||''} ${med?.name||name||''}`.toLowerCase(); if(/morphine|pethidine|codeine|tramadol/.test(t)) return 'NARCOTIC'; if(/diazepam|clonazepam|alprazolam|lorazepam/.test(t)) return 'CONTROLLED'; if(/amoxicillin|azithromycin|cefixime|ciprofloxacin|metronidazole|doxycycline|\bamoxil\b|\bazithro\b|\bcefix\b|\bciprocin\b|\bflagyl\b|\bdoxiva\b/.test(t)) return 'ANTIBIOTIC'; if(/montelukast|atorvastatin|esomeprazole|omeprazole|pantoprazole|metformin|amlodipine|losartan|\bmonas\b|\batova\b|\bseclo\b|\bmaxpro\b|\bpantonix\b|\bmetfo\b/.test(t)) return 'PRESCRIPTION'; return med?.drugSchedule||'OTC'; }

export async function getRegulatoryLogs(params: {
  pharmacyId: string;
  from?: Date;
  to?: Date;
  schedule?: string;
  limit?: number;
}) {
  const where: any = { pharmacyId: params.pharmacyId };
  if (params.from || params.to) {
    where.entryDate = {};
    if (params.from) where.entryDate.gte = params.from;
    if (params.to) where.entryDate.lte = params.to;
  }
  if (params.schedule) where.drugSchedule = params.schedule;

  const real = await prisma.regulatoryLog.findMany({
    where,
    orderBy: { entryDate: 'desc' },
    take: params.limit || 200,
    include: {
      medicine: { select: { id: true, name: true, brand: true } },
      reportedBy: { select: { id: true, name: true } },
    },
  }).catch(() => []);
  // Derive outward logs from sold items when none were recorded manually.
  const range: any = {}; if (params.from) range.gte = params.from; if (params.to) range.lte = params.to;
  const dw = Object.keys(range).length ? { createdAt: range } : {};
  const [orderItems, posItems] = await Promise.all([
    (prisma as any).orderItem.findMany({ where: { order: { pharmacyId: params.pharmacyId, status: { not: 'CANCELLED' }, ...dw } },
      select: { id: true, medicineId: true, medicineName: true, quantity: true, order: { select: { orderNumber: true, createdAt: true } } }, take: 300 }).catch(() => []),
    (prisma as any).posSaleItem.findMany({ where: { sale: { pharmacyId: params.pharmacyId, ...dw } },
      select: { id: true, medicineId: true, medicineName: true, quantity: true, sale: { select: { saleNumber: true, createdAt: true } } }, take: 300 }).catch(() => []),
  ]);
  const medIds = [...new Set([...orderItems, ...posItems].map((i: any) => i.medicineId).filter(Boolean))];
  const meds = medIds.length ? await prisma.medicine.findMany({ where: { id: { in: medIds } },
    select: { id: true, name: true, brand: true, genericName: true, drugSchedule: true, requiresPrescription: true } as any }).catch(() => []) : [];
  const mmap = new Map((meds as any[]).map((m) => [m.id, m]));
  const derived = [...orderItems.map((i: any) => ({ ...i, ref: i.order?.orderNumber, at: i.order?.createdAt })),
    ...posItems.map((i: any) => ({ ...i, ref: i.sale?.saleNumber, at: i.sale?.createdAt }))]
    .map((i: any) => { const med: any = mmap.get(i.medicineId); return {
      id: `derived-dgda-${i.id}`, logNumber: `AUTO-${i.ref || i.id}`, logType: 'OUTWARD',
      medicineId: i.medicineId, medicineName: med?.name || i.medicineName || 'Medicine',
      medicine: med || { id: i.medicineId, name: i.medicineName, brand: null },
      drugSchedule: med?.drugSchedule && med.drugSchedule!=='OTC' ? med.drugSchedule : inferSchedule(med, i.medicineName), batchNumber: null, quantity: -Number(i.quantity || 0),
      entryDate: i.at, createdAt: i.at, notes: 'Derived from sale', reportedBy: null, derived: true }; })
    .filter((l: any) => !params.schedule || l.drugSchedule === params.schedule);
  return [...derived, ...(real as any[])]
    .sort((a: any, b: any) => new Date(b.entryDate || b.createdAt).getTime() - new Date(a.entryDate || a.createdAt).getTime())
    .slice(0, params.limit || 200);
}

export async function generateDGDAReport(params: {
  pharmacyId: string;
  periodStart: Date;
  periodEnd: Date;
  reportType: string;
  userId: string;
}) {
  const logs = await getRegulatoryLogs({ pharmacyId: params.pharmacyId, from: params.periodStart, to: params.periodEnd, limit: 1000 });

  const narcoticCount = logs.filter(l => l.drugSchedule === 'NARCOTIC').length;
  const controlledCount = logs.filter(l => l.drugSchedule === 'CONTROLLED').length;

  const count = await prisma.dGDAReport.count({ where: { pharmacyId: params.pharmacyId } });
  const reportNumber = `DGDA-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

  return prisma.dGDAReport.create({
    data: {
      pharmacyId: params.pharmacyId,
      reportNumber,
      reportType: params.reportType,
      periodStart: params.periodStart,
      periodEnd: params.periodEnd,
      totalEntries: logs.length,
      narcoticCount,
      controlledCount,
      generatedById: params.userId,
      metadata: { logIds: logs.map(l => l.id) },
    },
  });
}
