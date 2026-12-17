# Patient Audit + Perfect Fix Guide
Audit: 15 Dec 2026, patient account, read-only. Kichu book/order/edit kora hoini.
Ekta oshudh cart e test er jonno add hoyechilo, remove kaj na koray cart ei roye geche.

## Verdict
Design onek jaygay premium, kintu biswas nosto kore: login state ekek page e ekek rokom,
test/placeholder data, Bangla-English mishano, slow spinner, kichu bhanga button.

## P0 — age eigulo (biswas + nirapotta)
1. Sob header e ek login state: login thakle home/telemedicine/blood-bank eo Dashboard dekhabe,
   "login required" flash bondho. Supabase session ek jayga theke pore header e dao.
2. Test data soraw: "Dr. Doctor", wallet e "Mock Gateway", gibberish centre/hospital info,
   placeholder registration. Eigulo thakle premium hobe na.
3. Doctor booking date ekdin age dekhay (15 Dec select korle 14/12) — Asia/Dhaka date use koro.
4. Antibiotic/IV oshudhe prescription chara order bondho rakho, warning dao.
5. Ambulance + home page e 999 emergency strip (`EmergencyStrip.tsx` package e ache).
6. Doctor consent e expiry + scope (sudhu prescription / sudhu report / somoy sima) dao.

## Profile page perfect
- `profile-completeness.ts` use kore honest % + "ki baki ache" list dekhaw (ekhon 100% bhul).
- Field baraw: jonmo tarikh, gender, emergency contact, district/upazila/postcode,
  height/weight, family member profile, email/phone verified badge.
- Notun section: Diagnostic Reports inbox (ekhon nai, boro gap), Favourites, Address book.
- Count milaw: prescription tile 2 vs summary 0, notification 9+ vs 27.
- Security: 2FA, session/device list, email/phone bodlano.
- Settings: notification preference, privacy, language select korle puro site sei bhashay.

## Home page perfect
- Login thakle personalised home: naam, porer appointment, report ready, reorder, due.
- Search sob jaygay: doctor + oshudh + test + hospital ek search e.
- "Soon" card komaw ba niche rakho, premium feel nosto kore.
- Biswas er proman sudhu sothik data diye, 757 doctor er beshir bhag directory-only hole
  "verified" kotha sabdhane use koro.

## Flow perfect
- Doctor: asol chobi/fee, bookable ar directory alada, naam search kaj korbe,
  booking er age review step (patient, karon, cancellation policy).
- Oshudh: product page, pack size soho dam, cart remove kaj korbe, add hole badge dekhabe.
- Diagnostic: home collection, fasting/preparation info, report kobe pabe, reports inbox.
- Tee: symptom bujhe triage, red flag jiggesh, ek tap e booking (full package er AI diye hobe).

## Polish
- Desktop e soru column na, full width layout. Spinner er jaygay skeleton, speed baraw.
- Tee bubble ekbar dekhiye bondho kora jabe, button er upor uthbe na.
- Company email footer e, personal Gmail na. Protita page er alada title.
- Spelling thik: diagonstic, realeble, managment, Dhanmandi.

## Install (current branch ei, checkout nai)
```
unzip -o Tshastho_Patient_Fix_Package.zip -d patient-fix
```

```
mkdir -p src/lib src/components
```

```
cp patient-fix/src/lib/profile-completeness.ts src/lib/
```

```
cp patient-fix/src/components/EmergencyStrip.tsx src/components/
```

```
npm run dev
```

Home ar ambulance page e `<EmergencyStrip />` bosao, profile e completeness helper bosao.
Baki fix gulo data/code er, kon file e hobe screenshot pathale line dhore bole dibo.
