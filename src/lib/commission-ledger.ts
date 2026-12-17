// Commission Ledger + Order Pay fix (16 Dec 2026 audit).
// Bug found: Ledger/Order Pay read a separate commission table that is
// empty, while Accounts computes commission from orders (৳4,614.21).
// Fix: derive ledger and payable from the SAME order commission data
// Accounts uses. One source of truth, no contradiction.

export type CommissionOrder = {
  id: string;
  referrerId: string | null;
  referrerName: string;
  referrerType: "doctor" | "agent";
  billed: number;
  paid: number; // patient paid
  commissionEarned: number;
  commissionPaid: number;
  createdAt: string;
};

export const payableOf = (o: CommissionOrder) =>
  Math.max(0, o.commissionEarned - o.commissionPaid);

// Only pay commission on money actually collected from the patient.
// Commission on due orders stays pending until the patient pays.
export const payableNowOf = (o: CommissionOrder) =>
  o.billed > 0 ? payableOf(o) * Math.min(1, o.paid / o.billed) : 0;

export function ledgerByReferrer(orders: CommissionOrder[]) {
  const map = new Map<string, {
    referrerId: string; name: string; type: string;
    earned: number; paid: number; unpaid: number; payableNow: number; orders: number;
  }>();
  for (const o of orders) {
    if (!o.referrerId) continue;
    const row = map.get(o.referrerId) ?? {
      referrerId: o.referrerId, name: o.referrerName, type: o.referrerType,
      earned: 0, paid: 0, unpaid: 0, payableNow: 0, orders: 0,
    };
    row.earned += o.commissionEarned;
    row.paid += o.commissionPaid;
    row.unpaid += payableOf(o);
    row.payableNow += payableNowOf(o);
    row.orders += 1;
    map.set(o.referrerId, row);
  }
  return [...map.values()].sort((a, b) => b.unpaid - a.unpaid);
}

export function ledgerTotals(orders: CommissionOrder[]) {
  const rows = ledgerByReferrer(orders);
  return {
    earned: rows.reduce((s, r) => s + r.earned, 0),
    paid: rows.reduce((s, r) => s + r.paid, 0),
    unpaid: rows.reduce((s, r) => s + r.unpaid, 0),
    payableNow: rows.reduce((s, r) => s + r.payableNow, 0),
  };
}

// Order Pay selector must include EVERY referrer who appears on any
// order, not only a separate referrers table (audit: Kasim Uddin missing).
export function paySelectorOptions(orders: CommissionOrder[]) {
  return ledgerByReferrer(orders).map((r) => ({
    id: r.referrerId,
    label: `${r.name} (${r.type}) — pending ৳${r.payableNow.toFixed(2)}`,
    pending: r.payableNow,
  }));
}
