// Remaining diagnostic fixes (16 Dec 2026 recheck).
// 1) Profit must deduct commission PAYABLE, not only paid.
//    Audit: collected 65300, payable 4614.21 -> true profit 60685.79,
//    margin 93.0%, NOT 65300 / 100%.
export function trueProfit(collected: number, expenses: number, refunds: number,
  commissionEarned: number, commissionPaid: number) {
  const payable = Math.max(0, commissionEarned - commissionPaid);
  const profit = collected - expenses - refunds - payable;
  return { payable, profit, marginPercent: collected > 0 ? (profit / collected) * 100 : 0 };
}

// 2) Every date in Asia/Dhaka. Commission pages showed 15 Dec for
//    16 Dec orders because of UTC formatting.
export function dhakaDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric",
  }).format(new Date(iso));
}
export function dhakaDayKey(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date(iso));
}
// Period filter by Dhaka day, so "today" matches Orders page.
export function inDhakaPeriod(iso: string, fromKey: string, toKey: string) {
  const k = dhakaDayKey(iso);
  return k >= fromKey && k <= toKey;
}

// 3) Kasim ৳80 mismatch: Ledger vs Order Pay must use the same
//    commission rows. Round once at display, never per row.
export const taka = (n: number) => `৳${n.toFixed(2)}`;
export const sumTaka = (rows: number[]) => rows.reduce((s, n) => s + n, 0);
