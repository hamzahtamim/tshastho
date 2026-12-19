import { BD_DISTRICTS } from "@/lib/ambulance";
export { BD_DISTRICTS };
export const HC_SERVICES=[
 {id:"CAREGIVER",bn:"কেয়ারগিভার / অ্যাটেনডেন্ট",en:"Caregiver / Attendant",role:"CAREGIVER",whoBn:"প্রশিক্ষিত কেয়ারগিভার",whoEn:"Trained caregiver",doBn:"গোসল, পোশাক, খাবার, হাঁটা, ওষুধের reminder, সঙ্গ",doEn:"Bathing, dressing, feeding, mobility, medicine reminder, companionship",notBn:"ইনজেকশন, IV, রোগ নির্ণয়, প্রেসক্রিপশন নয়",notEn:"No injection, IV, diagnosis or prescription",price:900,unit:"SHIFT12"},
 {id:"NURSE",bn:"নার্সিং কেয়ার",en:"Nursing Care",role:"NURSE",whoBn:"যাচাইকৃত ডিপ্লোমা/BSc নার্স",whoEn:"Verified diploma/BSc nurse",doBn:"ড্রেসিং, vitals, প্রেসক্রিপশন অনুযায়ী ইনজেকশন/IV, ক্যাথেটার ও টিউব যত্ন",doEn:"Dressing, vitals, prescribed injection/IV, catheter & tube care",notBn:"নিজে রোগ নির্ণয় বা প্রেসক্রিপশন বদলানো নয়",notEn:"No diagnosis or prescription change",price:1300,unit:"SHIFT12"},
 {id:"PHYSIO",bn:"ফিজিওথেরাপি",en:"Physiotherapy",role:"PHYSIO",whoBn:"যাচাইকৃত ফিজিওথেরাপিস্ট",whoEn:"Verified physiotherapist",doBn:"স্ট্রোক, ব্যথা ও অপারেশন-পরবর্তী থেরাপি, exercise plan, progress মাপা",doEn:"Stroke, pain & post-op therapy, exercise plan, progress measurement",notBn:"ওষুধের প্রেসক্রিপশন নয়",notEn:"No medicine prescription",price:1100,unit:"VISIT"},
 {id:"DOCTOR_VISIT",bn:"ডাক্তারের হোম ভিজিট",en:"Doctor Home Visit",role:"DOCTOR",whoBn:"BMDC যাচাইকৃত চিকিৎসক",whoEn:"BMDC-verified doctor",doBn:"পরীক্ষা, রোগ নির্ণয়, প্রেসক্রিপশন, referral ও discharge review",doEn:"Examination, diagnosis, prescription, referral & discharge review",notBn:"BMDC যাচাই ছাড়া সেবা নয়",notEn:"No service without BMDC verification",price:5500,unit:"VISIT"},
 {id:"MOTHER_BABY",bn:"মা ও নবজাতক যত্ন",en:"Mother & Newborn Care",role:"NURSE",whoBn:"যাচাইকৃত নার্স/মিডওয়াইফ সহায়ক",whoEn:"Verified nurse/midwife support",doBn:"নবজাতকের যত্ন, প্রসব-পরবর্তী মায়ের যত্ন, বুকের দুধে সহায়তা",doEn:"Newborn care, postpartum mother care, breastfeeding support",notBn:"জ্বর/শ্বাসকষ্টে দ্রুত চিকিৎসকের কাছে referral",notEn:"Fever/breathing trouble referred to doctor fast",price:1400,unit:"SHIFT12"},
 {id:"ELDERLY",bn:"বয়স্কদের যত্ন",en:"Elderly Care",role:"CAREGIVER",whoBn:"প্রশিক্ষিত কেয়ারগিভার",whoEn:"Trained caregiver",doBn:"দৈনন্দিন যত্ন, fall prevention, dementia-বান্ধব সঙ্গ, vitals record",doEn:"Daily care, fall prevention, dementia-friendly companionship, vitals record",notBn:"ক্লিনিক্যাল procedure নয়",notEn:"No clinical procedures",price:950,unit:"SHIFT12"},
 {id:"STROKE",bn:"স্ট্রোক রিকভারি",en:"Stroke Recovery",role:"NURSE",whoBn:"নার্স + ফিজিওথেরাপি সমন্বয়",whoEn:"Nurse + physiotherapy coordination",doBn:"Mobility, bedsore prevention, খাবার ও ওষুধের তদারকি, therapy follow-up",doEn:"Mobility, bedsore prevention, feeding & medicine supervision, therapy follow-up",notBn:"নতুন স্ট্রোকের লক্ষণে প্রথমে 999",notEn:"New stroke signs: call 999 first",price:1600,unit:"SHIFT12"},
 {id:"PALLIATIVE",bn:"প্যালিয়েটিভ / আরামদায়ক যত্ন",en:"Palliative Comfort Care",role:"NURSE",whoBn:"নার্স ও পরিবার সহায়তা",whoEn:"Nurse & family support",doBn:"ব্যথা ও অস্বস্তিতে আরাম, পরিচ্ছন্নতা, পরিবারের মানসিক সহায়তা",doEn:"Pain & comfort care, hygiene, family emotional support",notBn:"চিকিৎসকের পরিকল্পনা ছাড়া ওষুধ বদল নয়",notEn:"No medicine change without doctor's plan",price:1500,unit:"SHIFT12"},
 {id:"SAMPLE",bn:"বাড়ি থেকে স্যাম্পল সংগ্রহ",en:"Home Sample Collection",role:"SAMPLE",whoBn:"প্রশিক্ষিত স্যাম্পল কালেক্টর",whoEn:"Trained sample collector",doBn:"রক্ত/প্রস্রাব স্যাম্পল সঠিক label ও transport protocol-এ ল্যাবে পৌঁছানো",doEn:"Blood/urine sample with correct labelling & transport to lab",notBn:"রিপোর্ট ব্যাখ্যা করে চিকিৎসা নয়",notEn:"No treatment advice from reports",price:300,unit:"VISIT"},
 {id:"EQUIPMENT",bn:"সরঞ্জাম ও অক্সিজেন",en:"Equipment & Oxygen",role:"EQUIPMENT",whoBn:"যাচাইকৃত equipment provider",whoEn:"Verified equipment provider",doBn:"Hospital bed, wheelchair, oxygen, nebulizer ডেলিভারি, setup ও return tracking",doEn:"Hospital bed, wheelchair, oxygen, nebulizer delivery, setup & return tracking",notBn:"CPAP/BiPAP চিকিৎসকের নির্দেশনা ছাড়া setup নয়",notEn:"No CPAP/BiPAP setup without doctor's instruction",price:800,unit:"DAY"},
] as const;
export const HC_SHIFTS=[
 {id:"VISIT",bn:"একটি ভিজিট",en:"Single visit",mult:0.6},
 {id:"SHIFT8",bn:"৮ ঘণ্টা",en:"8 hours",mult:0.8},
 {id:"SHIFT12",bn:"১২ ঘণ্টা",en:"12 hours",mult:1},
 {id:"SHIFT24",bn:"২৪ ঘণ্টা (২ shift roster)",en:"24 hours (2-shift roster)",mult:1.9},
 {id:"MONTHLY",bn:"মাসিক প্যাকেজ (২৬ দিন)",en:"Monthly package (26 days)",mult:22},
] as const;
export const HC_PACKAGES=[
 {id:"ESSENTIAL",bn:"Essential",en:"Essential",descBn:"কেয়ারগিভার, দৈনন্দিন যত্ন ও reminder",descEn:"Caregiver, daily care & reminders"},
 {id:"CLINICAL",bn:"Clinical",en:"Clinical",descBn:"নার্স, vitals, ড্রেসিং ও প্রেসক্রিপশন অনুযায়ী procedure",descEn:"Nurse, vitals, dressing & prescribed procedures"},
 {id:"RECOVERY",bn:"Recovery",en:"Recovery",descBn:"নার্স + ফিজিওথেরাপি + ডাক্তার review",descEn:"Nurse + physiotherapy + doctor review"},
 {id:"ELDERLY_MONTHLY",bn:"Elderly Monthly",en:"Elderly Monthly",descBn:"নির্দিষ্ট shift, সাপ্তাহিক supervisor report",descEn:"Fixed shifts, weekly supervisor report"},
 {id:"PALLIATIVE_COMFORT",bn:"Palliative Comfort",en:"Palliative Comfort",descBn:"নার্স/কেয়ারগিভার + ডাক্তার review + পরিবার সহায়তা",descEn:"Nurse/caregiver + doctor review + family support"},
 {id:"PROBASHI",bn:"Probashi Parents",en:"Probashi Parents",descBn:"বিদেশ থেকে বাবা-মায়ের care report, ওষুধ ও স্যাম্পল সমন্বয়",descEn:"Parents' care reports, medicine & sample coordination from abroad"},
];
export const RED_FLAGS=[
 {id:"breathing",bn:"শ্বাসকষ্ট",en:"Breathing difficulty"},
 {id:"chest",bn:"বুকব্যথা",en:"Chest pain"},
 {id:"unconscious",bn:"অজ্ঞান / সাড়া নেই",en:"Unconscious / unresponsive"},
 {id:"stroke",bn:"মুখ বাঁকা, হাত-পা দুর্বল, কথা জড়ানো",en:"Face droop, limb weakness, slurred speech"},
 {id:"bleeding",bn:"অতিরিক্ত রক্তপাত",en:"Heavy bleeding"},
 {id:"feverBaby",bn:"শিশুর জ্বর ও খাওয়া বন্ধ",en:"Baby fever & not feeding"},
];
export const HC_ROLES=["CAREGIVER","NURSE","PHYSIO","DOCTOR","SAMPLE","EQUIPMENT","AGENCY","HOSPITAL_PARTNER"];
export const DEFAULT_PRICE_RULES=HC_SERVICES.map(s=>({service:s.id,basePrice:s.price,travelFee:150,commissionRate:12}));
export function serviceOf(id:string){return HC_SERVICES.find(s=>s.id===id);}
export function shiftOf(id:string){return HC_SHIFTS.find(s=>s.id===id);}
export function priceEstimate(rule:any,serviceId:string,shiftId:string,opts:{night?:boolean;equipmentFee?:number;discount?:number}={}){
 const svc=serviceOf(serviceId);const shift=shiftOf(shiftId);
 const base=Number(rule?.basePrice??svc?.price??0);
 // Unit onujayi hisab: VISIT service (physio/doctor/sample) sudhu ek visit-er
 // dam — monthly/shift multiplier-e doctor ৳121,000 hoye jeto, seta bondho.
 // DAY service (equipment) din hisabe: 1 din = base, monthly = 22x (26 din, chhar shoho).
 // SHIFT12 service ager motoi shift multiplier.
 const mult=!svc?(shift?.mult??1)
  :svc.unit==="VISIT"?1
  :svc.unit==="DAY"?(shiftId==="MONTHLY"?22:1)
  :(shift?.mult??1);
 const serviceFee=Math.round(base*mult);
 const travelFee=shiftId==="MONTHLY"?0:Number(rule?.travelFee??150);
 const nightSurcharge=opts.night?Math.round(serviceFee*0.2):0;
 const equipmentFee=Math.max(0,Number(opts.equipmentFee||0));
 const discount=Math.max(0,Number(opts.discount||0));
 const total=Math.max(0,serviceFee+travelFee+nightSurcharge+equipmentFee-discount);
 const commissionRate=Number(rule?.commissionRate??12);
 const commission=Math.round((serviceFee+nightSurcharge)*commissionRate/100);
 const providerPayable=Math.max(0,total-commission);
 return {serviceFee,travelFee,nightSurcharge,equipmentFee,discount,total,commission,commissionRate,providerPayable};
}
export function normalizePhone(p:any){const d=String(p||"").replace(/\D/g,"");return d.startsWith("880")?d.slice(2):d;}
export function validBdMobile(p:any){return /^01[3-9]\d{8}$/.test(normalizePhone(p));}
export function bookingCode(id:string){return "HC-"+String(id).slice(-6).toUpperCase();}
export function validateBooking(b:any){
 const e:Record<string,string>={};
 if(!/[A-Za-z\u0980-\u09FF]{2,}/.test(String(b?.patientName||"")))e.patientName="রোগীর নাম লিখুন / Enter patient name";
 if(!validBdMobile(b?.phone))e.phone="সঠিক ১১ ডিজিটের মোবাইল দিন (01 দিয়ে শুরু) / Enter valid 11-digit mobile";
 if(!serviceOf(b?.service))e.service="সেবা বাছাই করুন / Select a service";
 if(!shiftOf(b?.shift))e.shift="Shift বাছাই করুন / Select shift";
 else if(serviceOf(b?.service)?.unit==="VISIT"&&b.shift!=="VISIT")e.shift="এই সেবা এক visit হিসেবে — Single visit বাছাই করুন / This service is per visit — choose Single visit";
 if(!BD_DISTRICTS.includes(b?.district))e.district="জেলা বাছাই করুন / Select district";
 if(String(b?.address||"").trim().length<8)e.address="বাড়ির ঠিকানা ও landmark লিখুন / Enter home address & landmark";
 const todayDhaka=new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Dhaka"});
 if(!b?.date||isNaN(Date.parse(b.date)))e.date="তারিখ বাছাই করুন / Select date";
 else if(String(b.date).slice(0,10)<todayDhaka)e.date="অতীতের তারিখ দেওয়া যাবে না / Date cannot be in the past";
 else if(String(b.date).slice(0,10)>new Date(Date.now()+90*86400000).toLocaleDateString("en-CA",{timeZone:"Asia/Dhaka"}))e.date="৯০ দিনের বেশি আগাম বুকিং নয় / Booking max 90 days ahead";
 if(b?.timeSlot){const m=/^(\d{2}):(\d{2})$/.exec(String(b.timeSlot));
  if(!m||+m[1]>23||+m[2]>59)e.timeSlot="সঠিক সময় দিন / Enter a valid time";
  else if(String(b.date).slice(0,10)===todayDhaka){const nowDhaka=new Date().toLocaleTimeString("en-GB",{timeZone:"Asia/Dhaka",hour12:false}).slice(0,5);
   if(String(b.timeSlot)<nowDhaka)e.timeSlot="আজকের এই সময় পার হয়ে গেছে / This time today has already passed";}}
 if(Array.isArray(b?.redFlags)&&b.redFlags.length&&!b?.redFlagAck)e.redFlags="জরুরি লক্ষণ আছে — আগে 999-এ কল করুন, তারপর নিশ্চিত করুন / Emergency signs present — call 999 first, then confirm";
 return e;
}
export function validateProvider(b:any){
 const e:Record<string,string>={};
 if(!/[A-Za-z\u0980-\u09FF]{2,}/.test(String(b?.name||"")))e.name="নাম লিখুন / Enter name";
 if(!validBdMobile(b?.phone))e.phone="সঠিক মোবাইল দিন / Enter valid mobile";
 if(!HC_ROLES.includes(b?.role))e.role="ভূমিকা বাছাই করুন / Select role";
 if(!BD_DISTRICTS.includes(b?.district))e.district="জেলা বাছাই করুন / Select district";
 if(String(b?.nid||"").replace(/\D/g,"").length<10)e.nid="NID নম্বর দিন (যাচাইয়ের জন্য) / Enter NID number for verification";
 if(["NURSE","DOCTOR","PHYSIO"].includes(b?.role)&&String(b?.registrationNo||"").trim().length<3)e.registrationNo="Registration নম্বর বাধ্যতামূলক (নার্স/BMDC/ফিজিও) / Registration number required";
 if(["AGENCY","HOSPITAL_PARTNER","EQUIPMENT"].includes(b?.role)&&String(b?.tradeLicence||"").trim().length<3)e.tradeLicence="Trade licence বাধ্যতামূলক / Trade licence required";
 const futureDate=(d:any)=>{const t=Date.parse(d||"");return Number.isFinite(t)&&t+86400000>Date.now();};
 if(!futureDate(b?.documentExpiry))e.documentExpiry="Document expiry ভবিষ্যতের তারিখ দিন / Enter a future document expiry date";
 if(["NURSE","DOCTOR","PHYSIO"].includes(b?.role)&&!futureDate(b?.registrationExpiry))e.registrationExpiry="Registration expiry ভবিষ্যতের তারিখ দিন / Enter a future registration expiry date";
 else if(b?.registrationExpiry&&!futureDate(b.registrationExpiry))e.registrationExpiry="Registration expiry অতীতের তারিখ নয় / Registration expiry cannot be in the past";
 const exp=Number(b?.experienceYears||0);if(!Number.isFinite(exp)||exp<0||exp>60)e.experienceYears="অভিজ্ঞতা ০–৬০ বছর / Experience 0-60 years";
 if(!b?.consent)e.consent="আচরণবিধি, গোপনীয়তা ও safeguarding সম্মতি দিন / Accept code of conduct, privacy & safeguarding";
 return e;
}
export const HC_STATUSES=["SEARCHING","ASSESSMENT","ASSIGNED","ON_THE_WAY","ARRIVED","IN_CARE","COMPLETED","CANCELLED","NO_PROVIDER"];
/** Expiry date-er din shesh porjonto valid (date-only value UTC midnight-e thake). */
export function expiryPassed(d:any){if(!d)return false;const t=new Date(d).getTime();return !Number.isFinite(t)||t+86400000<=Date.now();}
export function docExpired(p:any){return [p?.documentExpiry,p?.registrationExpiry].some(expiryPassed);}
export function docExpiringSoon(p:any,days=30){const lim=Date.now()+days*86400000;return [p?.documentExpiry,p?.registrationExpiry].some(d=>d&&new Date(d).getTime()+86400000>Date.now()&&new Date(d).getTime()<lim);}
export function isNightTime(timeSlot:any){const m=/^(\d{2}):/.exec(String(timeSlot||""));if(!m)return false;const h=+m[1];return h>=20||h<6;}
export function normalizeOtp(v:any){return String(v||"").replace(/[০-৯]/g,(c:string)=>String("০১২৩৪৫৬৭৮৯".indexOf(c))).replace(/\D/g,"");}
export function providerEligible(p:any){return p&&p.status==="APPROVED"&&p.isOnline&&!docExpired(p);}
