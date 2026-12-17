# Diagnostic Baki Fix — 16 Dec 2026 recheck er por

## Code fix (ei package e)
1. Profit/margin: Dashboard, Accounts, Finance e `trueProfit()` bosao.
   collected ৳65,300, payable ৳4,614.21 → profit ৳60,685.79, margin ~93%.
   Label: "Net profit (after commission payable)".
2. Date: Commission Ledger + Order Commission e `dhakaDate()` bosao,
   period filter `inDhakaPeriod()` diye. 16 Dec er order 16 Dec ei dekhabe.
3. Kasim ৳80 mismatch: Ledger ar Order Pay ek-i commission row theke
   `sumTaka()` diye jog koro, row onujayi round korbe na, display te `taka()`.
4. Loading: protita page e data ashar age `LoadingState`, ৳0/empty na.
5. Reception: search er age active test list dekhabe; list load na hole
   LoadingState, "No active tests" sudhu sotti 0 hole.

## Data fix (admin theke, code na)
6. Tests: sell korbe emon test price + commission diye active koro (ekhon 16/504).
7. Letterhead/branding: "Haij diagonstic" → sothik naam, tagline
   "Accurate, reliable, timely", address/phone thik, asol logo.
8. Signatories: "sinologist" → "Sonologist", "Mbbs" → "MBBS".
9. Agent commission: patient due thakle payable dekhabe na (payableNow).

## Install (current branch, checkout na)
unzip -o Tshastho_Diagnostic_Remaining_Fix.zip -d diag-fix-v3
mkdir -p src/lib src/components
cp diag-fix-v3/src/lib/*.ts src/lib/
cp diag-fix-v3/src/components/*.tsx src/components/
npm run dev

Page gulo te uporer 1-5 onujayi import bosao. Atkale screenshot pathao.
Sesh hole bolo, ami abar check kore profit ৳60,685.79 ar date 16 Dec confirm korbo.
