// Diagnostic accounting helpers — audit-verified formulas (15 Dec 2026).
// Core rule: billed = paid + due. Profit must deduct commission PAYABLE,
// not only commission paid, otherwise profit/margin are overstated.

export type OrderMoney = {
  subtotal: number;
  discount: number;
  billed: number;
  paid: number;
  commissionEarned: number;
  commissionPaid: number;
};

export const dueOf = (o: OrderMoney) => Math.max(0, o.billed - o.paid);
export const commissionPayableOf = (o: OrderMoney) =>
  Math.max(0, o.commissionEarned - o.commissionPaid);

export function summarise(orders: OrderMoney[], expenses = 0, refunds = 0) {
  const billed = orders.reduce((s, o) => s + o.billed, 0);
  const collected = orders.reduce((s, o) => s + o.paid, 0);
  const due = orders.reduce((s, o) => s + dueOf(o), 0);
  const discount = orders.reduce((s, o) => s + o.discount, 0);
  const commissionEarned = orders.reduce((s, o) => s + o.commissionEarned, 0);
  const commissionPaid = orders.reduce((s, o) => s + o.commissionPaid, 0);
  const commissionPayable = commissionEarned - commissionPaid;
  // True profit: deduct commission payable, not only paid.
  const trueProfit = collected - refunds - expenses - commissionPayable;
  const retainedAccrual = billed - commissionEarned - expenses;
  const cashAfterCommission = collected - commissionPayable;
  return {
    billed, collected, due, discount,
    commissionEarned, commissionPaid, commissionPayable,
    trueProfit, retainedAccrual, cashAfterCommission,
    marginPercent: collected > 0 ? (trueProfit / collected) * 100 : 0,
  };
}

// Allocate an order discount across its tests pro-rata, so Top Tests
// revenue sums to billed (not gross). Audit example: subtotal 600,
// discount 50 -> CBC 400 becomes 366.67, Urine 200 becomes 183.33.
export function allocateDiscount(prices: number[], discount: number): number[] {
  const subtotal = prices.reduce((s, p) => s + p, 0);
  if (subtotal <= 0 || discount <= 0) return prices;
  return prices.map((p) => p - (p / subtotal) * discount);
}

// Always format dates in Asia/Dhaka. Using UTC shifted early-morning
// orders one day early on the Order Commission page.
export function dhakaDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date(iso)); // YYYY-MM-DD in Dhaka time
}

// Money display: keep paisa everywhere (Order Commission rounded to
// whole taka and disagreed by ৳0.33 with Ledger/Accounts).
export const taka = (n: number) =>
  "৳" + n.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
