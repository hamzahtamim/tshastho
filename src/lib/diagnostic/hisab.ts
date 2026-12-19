import { n, r2, dead } from "@/lib/diagnostic/accounts";

/* ONE hisab definition for Reports + Finance + Branches.
   Age prottek page nijer moto hisab korto bole ek-i month-e
   Reports billed 68,600 / due 6,900 / tests 38 ar
   Branches-Finance billed 69,800 / due 3,600 / tests 36 dekhato.
   Ekhon shobai ei file-er niyom-i use kore:
   - Live order = CANCELLED/VOID/VOIDED bad.
   - Billed = live order-er total jog.
   - Due = order total - oi order-e deya net payment (refund bad),
     kokhono negative na. Order-er purono `due` field stale hote pare
     (payment-er por update na hole), tai due field theke na niye
     payment theke derive kora hoy — billed = paid + due mile jay.
   - Tests = live order-er live item (cancelled item bad).
   - Payment method normalize: "bKash"/"BKASH"/"Bkash" shob ek "BKASH",
     label "bKash". Age ek page-e Cash+bKash, arek page-e sudhu Cash
     dekhato karon method spelling alada chilo.
   - Expense alada alada label: expense entry, commission earned,
     total khoroch = duto jog. Commission-ke sudhu "Expense" bola hobe na. */

export const liveOrder = (o: any) => !dead(o?.status);
export const liveItem = (i: any) => !dead(i?.status) && !dead(i?.order?.status);

export function normalizeMethod(m: unknown): string {
  const s = String(m ?? "").trim().toUpperCase().replace(/[\s_-]+/g, "");
  if (!s) return "OTHER";
  if (s === "BKASH") return "BKASH";
  if (s === "NAGAD") return "NAGAD";
  if (s === "ROCKET") return "ROCKET";
  if (s === "CASH") return "CASH";
  if (s === "CARD" || s === "CREDITCARD" || s === "DEBITCARD") return "CARD";
  if (s === "BANK" || s === "BANKTRANSFER" || s === "TRANSFER") return "BANK";
  if (s === "CHEQUE" || s === "CHECK") return "CHEQUE";
  return s;
}

export const methodLabel = (m: unknown): string => {
  const k = normalizeMethod(m);
  return ({ BKASH: "bKash", CASH: "Cash", NAGAD: "Nagad", ROCKET: "Rocket", CARD: "Card", BANK: "Bank", CHEQUE: "Cheque", OTHER: "Other" } as Record<string, string>)[k] ?? k;
};

/** Net paid per order id (refund bad), payment row theke. */
export function paidByOrder(pays: any[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const p of pays ?? []) {
    const id = p?.orderId ?? p?.order?.id;
    if (!id) continue;
    const a = Math.abs(n(p.amount));
    m.set(id, (m.get(id) ?? 0) + (p.isRefund ? -a : a));
  }
  return m;
}

/** Ekta order-er baki due — payment theke derive, stale due field na. */
export const dueOf = (o: any, paid: Map<string, number>) =>
  r2(Math.max(0, n(o?.total) - (paid.get(o?.id) ?? 0)));

/** Live order list theke billed/discount/due — shob page-e ek-i. */
export function orderTotals(orders: any[], paid: Map<string, number>) {
  const live = (orders ?? []).filter(liveOrder);
  return {
    live,
    orders: live.length,
    cancelled: (orders ?? []).length - live.length,
    billed: r2(live.reduce((s, o) => s + n(o.total), 0)),
    discount: r2(live.reduce((s, o) => s + n(o.discount), 0)),
    due: r2(live.reduce((s, o) => s + dueOf(o, paid), 0)),
  };
}

/** Method-wise net collection, normalized spelling-e group kore. */
export function methodTotals(pays: any[]) {
  const m = new Map<string, { method: string; label: string; in: number; refund: number; amount: number }>();
  for (const p of pays ?? []) {
    const k = normalizeMethod(p?.method);
    const row = m.get(k) ?? { method: k, label: methodLabel(k), in: 0, refund: 0, amount: 0 };
    const a = Math.abs(n(p.amount));
    if (p.isRefund) { row.refund += a; row.amount -= a; } else { row.in += a; row.amount += a; }
    m.set(k, row);
  }
  return [...m.values()]
    .map((x) => ({ ...x, in: r2(x.in), refund: r2(x.refund), amount: r2(x.amount) }))
    .filter((x) => x.in !== 0 || x.refund !== 0)
    .sort((a, b) => b.amount - a.amount);
}
