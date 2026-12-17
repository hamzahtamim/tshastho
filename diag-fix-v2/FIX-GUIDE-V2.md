# Diagnostic Fix V2 — 16 Dec 2026 A-to-Z audit er problem fix

## 1. Commission Ledger + Order Pay ৳0 (shobcheye boro)
Karon: Ledger/Order Pay alada khali table theke pore, Accounts order theke hisab kore.
Fix: `src/lib/commission-ledger.ts` — Ledger, Order Pay, Accounts ek-i order commission data theke hisab korbe.
- Ledger page e `ledgerByReferrer(orders)` + `ledgerTotals(orders)` bosao.
- Order Pay selector e `paySelectorOptions(orders)` — order e thaka sob referrer asbe.
- `payableNowOf`: patient taka na dile commission pay hobe na, due order er commission pending thakbe.

## 2. Profit/margin barano
`diagnostic-accounting.ts` er `summarise()` bebohar koro Dashboard/Finance/Accounts e.
Profit = collected − expense − commission PAYABLE. Margin = trueProfit/collected.
Audit example: collected ৳65,300, payable ৳4,614.21, asol profit ৳60,685.79.

## 3. Date/period mixing
Sob date `dhakaDate()` diye Asia/Dhaka te dekhabe. Dashboard e "Outstanding (all-time)" label dao, period card er pashe all-time figure label chara rekho na. Accounts er Cash Closing/Baki panel e range filter lagao ba "Today/All-time" label dao.

## 4. Loading e zero/blank
`DiagnosticLoading.tsx` skeleton bosao; data na asha porjonto ৳0/"No dues"/"No active tests" dekhabe na. Reception e search er age active test list dekhabe.

## 5. Test catalog: 16/504 active
Code fix na, data kaj: je test gulo sotti sell korbe, price + commission % diye active koro. Price chara active korbe na. 50% commission gulo check koro (USG).

## 6. Report/letterhead/branding gibberish
Data fix: centre naam spelling thik koro ("Haij diagonstic" → sothik naam), tagline "Accurate, reliable, timely", letterhead address/phone thik koro, logo poster photo na diye asol logo dao. Report e age/sex/phone patient data theke bosbe — khali thakle report ready bolbe na.

## 7. Notifications badge 2, panel khule na
Bell click e notification list panel khulte hobe; list khali hole "No notifications" dekhabe, badge count list er unread er sathe milte hobe.

## 8. Online payment off
Payment Setup e bKash/Nagad number bosiye manual TrxID verification on koro, na hole Online Pay page e "not configured" porishkar dekhabe.

## Install (current branch, checkout na)
unzip -o Tshastho_Diagnostic_Fix_V2.zip -d diag-fix-v2
mkdir -p src/lib src/components
cp diag-fix-v2/src/lib/*.ts src/lib/
cp diag-fix-v2/src/components/*.tsx src/components/
npm run dev

Tarpor page gulo te uporer 1-4 number onujayi import bosiye purono hisab bodle dao. Kothay atkale screenshot pathao, ami exact line bole dibo.
