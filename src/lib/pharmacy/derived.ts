import { prisma } from '@/lib/prisma';

export const round2 = (v: any) => Math.round(Number(v || 0) * 100) / 100;

export async function pharmacyIdForUser(user: any): Promise<string | null> {
  if (user?.parentPharmacyId) return user.parentPharmacyId;
  const p = await prisma.pharmacy.findFirst({ where: { userId: user.id }, select: { id: true } });
  return p?.id || null;
}

export type DerivedEntry = {
  id: string; pharmacyId: string; entryType: string; direction: 'CREDIT' | 'DEBIT';
  amount: number; balance: number; description: string; referenceId: string | null;
  referenceType: string; createdAt: Date; derived: true; createdBy: null;
};

/**
 * One source of truth for money that was never posted to PharmacyLedger.
 * Balance definition (labelled in UI): collected online + POS sales
 * minus platform commission, approved expenses and supplier payments.
 * Unpaid customer due and unpaid supplier due are NOT cash, so excluded.
 */
export async function derivedLedgerEntries(pharmacyId: string, from?: Date, to?: Date): Promise<DerivedEntry[]> {
  const range: any = {};
  if (from) range.gte = from;
  if (to) range.lte = to;
  const dateWhere = (from || to) ? { createdAt: range } : {};
  const p: any = prisma as any;
  const [orders, pos, expenses, purchases, settlements] = await Promise.all([
    p.order.findMany({ where: { pharmacyId, status: { not: 'CANCELLED' }, ...dateWhere }, orderBy: { createdAt: 'asc' }, take: 2000,
      select: { id: true, orderNumber: true, finalAmount: true, paidAmount: true, dueAmount: true, platformFee: true, createdAt: true } }).catch(() => []),
    p.posSale.findMany({ where: { pharmacyId, ...dateWhere }, orderBy: { createdAt: 'asc' }, take: 2000,
      select: { id: true, saleNumber: true, totalAmount: true, dueAmount: true, createdAt: true } }).catch(() => []),
    p.pharmacyExpense.findMany({ where: { pharmacyId, status: 'APPROVED', ...((from || to) ? { expenseDate: range } : {}) }, orderBy: { expenseDate: 'asc' }, take: 2000,
      select: { id: true, amount: true, description: true, expenseDate: true, category: true } }).catch(() => []),
    p.purchaseOrder.findMany({ where: { pharmacyId, status: { in: ['ORDERED', 'PARTIAL', 'RECEIVED'] }, ...dateWhere }, orderBy: { createdAt: 'asc' }, take: 2000,
      select: { id: true, purchaseNumber: true, totalAmount: true, paidAmount: true, createdAt: true } }).catch(() => []),
    p.settlementRequest.findMany({ where: { pharmacyId, status: { in: ['COMPLETED', 'PAID'] }, ...dateWhere }, orderBy: { createdAt: 'asc' }, take: 500,
      select: { id: true, requestNumber: true, netPayable: true, createdAt: true } }).catch(() => []),
  ]);

  const raw: Omit<DerivedEntry, 'balance'>[] = [];
  const push = (e: Omit<DerivedEntry, 'balance' | 'pharmacyId' | 'derived' | 'createdBy'>) =>
    raw.push({ ...e, pharmacyId, derived: true, createdBy: null });

  for (const o of orders) {
    const collected = round2(o.paidAmount ?? o.finalAmount);
    if (collected > 0) push({ id: `derived-order-${o.id}`, entryType: 'SALE', direction: 'CREDIT', amount: collected,
      description: `Online order ${o.orderNumber || o.id} (gross ৳${round2(o.finalAmount).toFixed(2)}${Number(o.dueAmount) > 0 ? `, due ৳${round2(o.dueAmount).toFixed(2)}` : ', fully paid'})`,
      referenceId: o.id, referenceType: 'Order', createdAt: o.createdAt });
    const fee = round2(o.platformFee);
    if (fee > 0) push({ id: `derived-fee-${o.id}`, entryType: 'ADJUSTMENT', direction: 'DEBIT', amount: fee,
      description: `Platform commission (5%) — order ${o.orderNumber || o.id}`,
      referenceId: o.id, referenceType: 'PlatformFee', createdAt: o.createdAt });
  }
  for (const s of pos) {
    const collected = round2(Number(s.totalAmount || 0) - Number(s.dueAmount || 0));
    if (collected > 0) push({ id: `derived-pos-${s.id}`, entryType: 'POS_SALE', direction: 'CREDIT', amount: collected,
      description: `POS sale ${s.saleNumber || s.id}`, referenceId: s.id, referenceType: 'PosSale', createdAt: s.createdAt });
  }
  for (const e of expenses) {
    if (Number(e.amount) > 0) push({ id: `derived-exp-${e.id}`, entryType: 'EXPENSE', direction: 'DEBIT', amount: round2(e.amount),
      description: e.description || e.category || 'Expense', referenceId: e.id, referenceType: 'PharmacyExpense', createdAt: e.expenseDate });
  }
  for (const po of purchases) {
    const paid = round2(po.paidAmount);
    if (paid > 0) push({ id: `derived-po-${po.id}`, entryType: 'PURCHASE', direction: 'DEBIT', amount: paid,
      description: `Supplier payment ${po.purchaseNumber || po.id}`, referenceId: po.id, referenceType: 'PurchaseOrder', createdAt: po.createdAt });
  }
  for (const s of settlements) {
    if (Number(s.netPayable) > 0) push({ id: `derived-set-${s.id}`, entryType: 'SETTLEMENT', direction: 'DEBIT', amount: round2(s.netPayable),
      description: `Settlement paid ${s.requestNumber || s.id}`, referenceId: s.id, referenceType: 'SettlementRequest', createdAt: s.createdAt });
  }

  raw.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  let bal = 0;
  return raw.map((e) => { bal = round2(bal + (e.direction === 'CREDIT' ? e.amount : -e.amount)); return { ...e, balance: bal }; });
}

export function summariseEntries(entries: { entryType: string; direction: string; amount: any }[]) {
  const summary: any = { totalCredit: 0, totalDebit: 0, byType: {} };
  for (const e of entries) {
    const amt = round2(e.amount);
    if (e.direction === 'CREDIT') summary.totalCredit = round2(summary.totalCredit + amt);
    else summary.totalDebit = round2(summary.totalDebit + amt);
    if (!summary.byType[e.entryType]) summary.byType[e.entryType] = { credit: 0, debit: 0, count: 0 };
    if (e.direction === 'CREDIT') summary.byType[e.entryType].credit = round2(summary.byType[e.entryType].credit + amt);
    else summary.byType[e.entryType].debit = round2(summary.byType[e.entryType].debit + amt);
    summary.byType[e.entryType].count++;
  }
  summary.netFlow = round2(summary.totalCredit - summary.totalDebit);
  return summary;
}

export const BALANCE_LABEL = 'Net collected balance (collected sales − platform commission − expenses − supplier payments)';
