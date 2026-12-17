# Diagnostic Management — Audit Report + Fix Guide
Audit date: 15 Dec 2026, diagnostic owner account, read-only, 2 rounds.

## Hisab verdict (over-sure)
Core hisab biswas kora jay:
- Billed ৳9,750 = Paid ৳5,800 + Due ৳3,950, protita order ei mileche
- Subtotal ৳9,800 − discount ৳50 = billed ৳9,750
- Orders / Finance / Accounts / Reports / Baki / Commission Ledger / Dashboard — sob page e eki hisab
- Commission payable ৳4,736.67 (Doctor ৳2,516.67 + Agent ৳2,220), paid ৳0
- Baki 5 order e ৳3,950, age bucket soho mileche

Kintu **profit biswas kora jabe na:**
- Page e profit ৳5,800, margin 100% dekhay, karon sudhu commission PAID (৳0) bad dey
- Commission payable ৳4,736.67 bad dile asol cash thake ৳5,800 − ৳4,736.67 = **৳1,063.33**
- Due order gulor upor commission pending ৳2,256.67 — patient taka na dile ei commission deya uchit na, page e warning ache, bhalo

## Fix list (priority onujayi)
1. **Profit e commission payable bad dao** — `src/lib/diagnostic-accounting.ts` er `summarise()` use koro Finance/Dashboard e. Margin o ekhan theke.
2. **Loading e 0 / "No dues" dekhabe na** — `src/components/DiagnosticLoading.tsx` use koro. Audit e Baki page age "No dues 🎉" dekhiye pore ৳3,950 esheche, Commission e ৳0 dekhiye pore ৳4,736.67. Eita bipodjonok.
3. **Date Asia/Dhaka te** — Order Commission e vorer order ekdin age dekhay (UTC bug). `dhakaDate()` use koro. Accounts chart e date label ulta (2026-01-09 hobe 2026-11-09).
4. **Top Tests e discount vag kore dao** — ekhon gross ৳9,800 dekhay, billed ৳9,750. `allocateDiscount()` use koro.
5. **Scope label porishkar koro** — Accounts e Baki list all-time, kintu 7-days view eo eki list label chara. Dashboard "Total Tests/Patients" asole period count, label bodlao "Ei somoye test/patient". Order Commission billed ৳7,950 sudhu commission-wala order, label dao.
6. **Paisa sob page e rakho** — Order Commission whole taka round kore, Ledger er sathe ৳0.33 mile na. `taka()` use koro.
7. **Centre profile edit** — naam/address/phone/opening hours edit form lagbe, approved status dekhate hobe. Naam spelling "diagonstic" thik korte hobe.
8. **Order status egiye nao** — report verified + paid hole status "Registered" theke "Completed" hobe.
9. **Online booking/payment chalu** — Payment Setup e bKash/Nagad number bosiye ON korte hobe, nahole online booking asbe na.
10. **Report file upload** — Lab e PDF/chobi upload option lagbe.
11. **Staff/signatory/template** — 0 dekhay, lab kajer naam er sathe mile na, setup korte hobe.
12. **Tee overlap** — dashboard e Tee niche content dheke dey, choto kore corner e rakho (full package e size komano ache).

## Install (current branch ei, checkout nai)
Zip repo root e upload kore ekta ekta kore:

```
unzip -o Tshastho_Diagnostic_Fix_Package.zip -d diagnostic-fix
```

```
mkdir -p src/lib src/components
```

```
cp diagnostic-fix/src/lib/diagnostic-accounting.ts src/lib/
```

```
cp diagnostic-fix/src/components/DiagnosticLoading.tsx src/components/
```

```
npm run dev
```

Tarpor Finance/Dashboard/Commission/Accounts page e purono profit hisab er jaygay
`summarise()` bosao, loading state e `LoadingRows` bosao, date e `dhakaDate()` bosao.
Kon file e bosate hobe bujhte na parle file er screenshot pathao, ami line dhore bole dibo.
