"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { tr6, fmtDate6, fmtDateTime6, todayDhaka, tomorrowDhaka, dhakaDateTimeLocalMin, fmtPrice6 } from "@/lib/i18n6";
import { BD_DISTRICTS, HC_ROLES } from "@/lib/home-care";
const inp="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600";
const lbl="mb-1 block text-xs font-bold text-slate-600";
export default function ProviderPage(){
 const {locale}=useLanguage() as any;const bn=locale==="bn";
 const t=(b:string,e:string)=>tr6(locale,b,e);
 const [mounted,setMounted]=useState(false);
 const [f,setF]=useState<any>({role:"CAREGIVER",district:"",source:"MARKETPLACE"});
 const [errors,setErrors]=useState<any>({});const [msg,setMsg]=useState("");const [busy,setBusy]=useState(false);
 const [dash,setDash]=useState<any>(null);const [lookup,setLookup]=useState("");
 useEffect(()=>{setMounted(true);const id=localStorage.getItem("hc-provider-id");if(id)loadDash(id);},[]);
 async function loadDash(id:string){
  const r=await fetch("/api/home-care/providers?id="+encodeURIComponent(id));const j=await r.json();
  if(r.ok){setDash(j);localStorage.setItem("hc-provider-id",id);}else setMsg(j.error||"Error");
 }
 async function register(e:any){e.preventDefault();setBusy(true);setErrors({});
  const r=await fetch("/api/home-care/providers",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"register",...f})});
  const j=await r.json();setBusy(false);
  if(!r.ok){setErrors(j.errors||{});setMsg(j.error||"Error");if(j.providerId)loadDash(j.providerId);return;}
  setMsg(j.message);setF({role:"CAREGIVER",district:"",source:"MARKETPLACE"});setErrors({}); // NID shoho form reset
  loadDash(j.provider.id);
 }
 async function act(action:string,extra:any={}){
  const r=await fetch("/api/home-care/providers",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,providerId:dash.provider.id,...extra})});
  const j=await r.json();setMsg(j.error||j.message||"Done");loadDash(dash.provider.id);
 }
 if(!mounted)return <main className="mx-auto max-w-5xl px-4 py-10"><div className="h-64 animate-pulse rounded-3xl bg-slate-100"/></main>;
 const p=dash?.provider;
 return <main className="mx-auto max-w-5xl px-4 py-6">
  <section className="rounded-3xl bg-gradient-to-br from-teal-700 to-emerald-600 p-6 text-white sm:p-8">
   <h1 className="text-3xl font-black">{t("হোম কেয়ার সেবাদাতা","Home Care Provider")}</h1>
   <p className="mt-1 text-teal-50">{t("নার্স, কেয়ারগিভার, ফিজিওথেরাপিস্ট, ডাক্তার, agency ও hospital partner — যাচাইয়ের পর সারা বাংলাদেশে কাজ করুন, হিসাব পরিষ্কার।","Nurses, caregivers, physiotherapists, doctors, agencies & hospital partners — work across Bangladesh after verification, with clear accounts.")}</p>
   <Link href="/home-care" className="mt-3 inline-block rounded-xl bg-white px-4 py-2 text-sm font-black text-teal-800">← {t("রোগীর পেজ","Patient page")}</Link>
  </section>
  {msg&&<p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">{msg}</p>}

  {p&&<section className="mt-6 rounded-3xl border bg-white p-5 shadow-sm">
   <div className="flex flex-wrap items-center justify-between gap-3">
    <div><h2 className="text-xl font-black">{p.name} <span className="text-sm text-slate-500">({p.role} • {p.district})</span></h2>
     <p className="text-sm">{t("অবস্থা","Status")}: <b className={p.status==="APPROVED"?"text-teal-700":"text-amber-700"}>{p.status}</b>
      {p.statusReason&&<> • {p.statusReason}</>} • ★ {p.rating||"—"} • {t("সম্পন্ন ভিজিট","Completed")} {dash.earnings.completed}</p>
     {!dash.documentExpired&&dash.documentExpiringSoon&&<p className="text-sm font-bold text-amber-700">{t("⚠️ Document/registration ৩০ দিনের মধ্যে expiry হবে — আগেই renew করুন।","⚠️ Documents expire within 30 days — renew early.")}</p>}
     {dash.documentExpired&&<p className="text-sm font-bold text-red-700">{t("⚠️ Document/registration expiry হয়েছে — renew না করলে online হওয়া যাবে না।","⚠️ Document/registration expired — renew before going online.")}</p>}
    </div>
    <button disabled={p.status!=="APPROVED"} onClick={()=>act("online",{isOnline:!p.isOnline})}
     className={`rounded-2xl px-5 py-3 font-black text-white disabled:opacity-40 ${p.isOnline?"bg-red-600":"bg-teal-700"}`}>
     {p.isOnline?t("Offline হোন","Go offline"):t("Online হোন","Go online")}</button>
   </div>
   <div className="mt-4 flex flex-wrap items-end gap-2 rounded-2xl bg-slate-50 p-3">
    <div><label className={lbl}>{t("নতুন document expiry","Renewed document expiry")}</label>
     <input type="date" id="hc-doc-exp" className={inp} min={tomorrowDhaka()}/></div>
    <div><label className={lbl}>{t("নতুন registration expiry","Renewed registration expiry")}</label>
     <input type="date" id="hc-reg-exp" className={inp} min={tomorrowDhaka()}/></div>
    <button onClick={()=>act("documents",{documentExpiry:(document.getElementById("hc-doc-exp") as HTMLInputElement).value||undefined,registrationExpiry:(document.getElementById("hc-reg-exp") as HTMLInputElement).value||undefined})}
     className="rounded-xl bg-slate-800 px-4 py-2.5 font-bold text-white">{t("Expiry renew সেভ","Save renewed expiry")}</button>
    <button onClick={()=>{localStorage.removeItem("hc-provider-id");setDash(null);setMsg(t("এই device থেকে Provider ID সরানো হয়েছে।","Provider ID removed from this device."));}}
     className="rounded-xl border px-4 py-2.5 font-bold">{t("এই device থেকে বের হোন","Forget me on this device")}</button>
   </div>
   <div className="mt-4 grid gap-3 sm:grid-cols-3">
    {[[t("মোট আয় (সম্পন্ন)","Earned (completed)"),dash.earnings.earned],[t("পরিশোধিত","Paid"),dash.earnings.paid],[t("বকেয়া payout","Payout due"),dash.earnings.due]].map(([a,v]:any)=>
     <div key={a} className="rounded-2xl bg-teal-50 p-4"><p className="text-xs font-bold text-slate-600">{a}</p><p className="text-2xl font-black text-teal-900">{fmtPrice6(v)}</p></div>)}
   </div>
   <div className="mt-4 flex flex-wrap gap-2">
    <input className={inp+" max-w-xs"} placeholder={t("Availability (যেমন: সকাল ৮টা–রাত ৮টা)","Availability (e.g. 8am–8pm)")} defaultValue={p.availability||""} id="hc-avail"/>
    <input className={inp+" max-w-[160px]"} placeholder={t("সাপ্তাহিক ছুটি","Weekly off")} defaultValue={p.weeklyOff||""} id="hc-off"/>
    <button onClick={()=>act("availability",{availability:(document.getElementById("hc-avail") as HTMLInputElement).value,weeklyOff:(document.getElementById("hc-off") as HTMLInputElement).value})}
     className="rounded-xl bg-slate-800 px-4 font-bold text-white">{t("Roster সেভ","Save roster")}</button>
   </div>
   <h3 className="mt-6 font-black">{t("আমার বুকিং ও ভিজিট","My bookings & visits")}</h3>
   {dash.bookings.length?dash.bookings.map((b:any)=><div key={b.id} className="mt-2 rounded-2xl border p-4 text-sm">
    <p><b>{b.code}</b> • {b.service} • {b.shift} • <b>{b.status}</b> • {fmtPrice6(b.total)} ({t("আপনার প্রাপ্য","your payable")} {fmtPrice6(b.providerPayable)})</p>
    <p className="text-slate-600">{b.patientName} • <a className="font-bold text-teal-700" href={`tel:${b.phone}`}>{b.phone}</a> • {b.address}, {b.upazila||""} {b.district} • {fmtDate6(b.date,locale)} {b.timeSlot||""}</p>
    {b.conditionNote&&<p className="text-slate-600">{b.conditionNote}</p>}
    {b.carePlan&&<p><b>Care plan:</b> {b.carePlan}</p>}
    <div className="mt-2 flex flex-wrap gap-2">
     {b.status==="ASSIGNED"&&<button onClick={()=>act("visit",{bookingId:b.id,status:"ON_THE_WAY"})} className="rounded-xl bg-teal-700 px-3 py-2 font-bold text-white">{t("রওনা হলাম","On the way")}</button>}
     {b.status==="ON_THE_WAY"&&<button onClick={()=>act("visit",{bookingId:b.id,status:"ARRIVED"})} className="rounded-xl bg-teal-700 px-3 py-2 font-bold text-white">{t("পৌঁছেছি","Arrived")}</button>}
     {b.status==="ARRIVED"&&<button onClick={()=>{const otp=prompt(t("পরিবারের check-in OTP দিন","Enter family check-in OTP"));if(otp)act("visit",{bookingId:b.id,status:"IN_CARE",otp:otp.trim()});}} className="rounded-xl bg-emerald-600 px-3 py-2 font-bold text-white">{t("OTP দিয়ে কাজ শুরু","Start care with OTP")}</button>}
     {b.status==="IN_CARE"&&<button onClick={()=>{
       const checklist=prompt(t("কাজের checklist (কী কী হলো)","Visit checklist (what was done)"))||"";
       const vitals=prompt("Vitals (BP, pulse, temp, SpO2, sugar)")||"";
       const familyReport=prompt(t("পরিবারের report (আজকের অবস্থা)","Family report (today's condition)"))||"";
       act("visit",{bookingId:b.id,status:"COMPLETED",checklist,vitals,familyReport,note:checklist});}}
      className="rounded-xl bg-emerald-700 px-3 py-2 font-bold text-white">{t("Checklist দিয়ে শেষ করুন","Complete with checklist")}</button>}
     <button onClick={()=>{const note=prompt(t("Incident/নিরাপত্তা report","Incident/safety report"));if(note)act("incident",{bookingId:b.id,note});}}
      className="rounded-xl border border-red-300 px-3 py-2 font-bold text-red-700">Incident</button>
    </div></div>)
    :<p className="mt-2 text-sm text-slate-600">{t("এখনো বুকিং নেই। Approve হয়ে online থাকলে matching বুকিং এখানে আসবে।","No bookings yet. Once approved and online, matched bookings appear here.")}</p>}
  </section>}

  <section className="mt-6 grid gap-6 lg:grid-cols-5">
   <form onSubmit={register} className="rounded-3xl border bg-white p-5 shadow-sm lg:col-span-3">
    <h2 className="text-xl font-black">{t("সেবাদাতা নিবন্ধন","Provider registration")}</h2>
    <p className="text-sm text-slate-600">{t("NID, registration ও reference যাচাই ছাড়া কেউ online হতে পারবেন না।","No one goes online without NID, registration & reference verification.")}</p>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
     <div><label className={lbl}>{t("নাম","Name")} *</label><input className={inp} value={f.name||""} onChange={e=>setF({...f,name:e.target.value})}/>{errors.name&&<p className="text-xs text-red-600">{errors.name}</p>}</div>
     <div><label className={lbl}>{t("মোবাইল (নিজের নামে)","Mobile (own name)")} *</label><input className={inp} placeholder="01XXXXXXXXX" value={f.phone||""} onChange={e=>setF({...f,phone:e.target.value})}/>{errors.phone&&<p className="text-xs text-red-600">{errors.phone}</p>}</div>
     <div><label className={lbl}>{t("ভূমিকা","Role")} *</label>
      <select className={inp} value={f.role} onChange={e=>setF({...f,role:e.target.value})}>{HC_ROLES.map(r=><option key={r}>{r}</option>)}</select></div>
     <div><label className={lbl}>{t("মডেল","Model")}</label>
      <select className={inp} value={f.source} onChange={e=>setF({...f,source:e.target.value})}>
       <option value="MARKETPLACE">{t("স্বতন্ত্র সেবাদাতা","Independent provider")}</option>
       <option value="AGENCY">Agency</option><option value="HOSPITAL_PARTNER">Hospital partner</option>
       <option value="TSHASTHO_OWN">{t("Tshastho নিজস্ব দল (ভবিষ্যৎ)","Tshastho own team (future)")}</option></select></div>
     <div><label className={lbl}>{t("জেলা","District")} *</label>
      <select className={inp} value={f.district} onChange={e=>setF({...f,district:e.target.value})}>
       <option value="">{t("জেলা বাছাই করুন","Select district")}</option>{BD_DISTRICTS.map(d=><option key={d}>{d}</option>)}</select>
      {errors.district&&<p className="text-xs text-red-600">{errors.district}</p>}</div>
     <div><label className={lbl}>{t("উপজেলা / সেবা এলাকা","Upazila / service area")}</label><input className={inp} value={f.upazila||""} onChange={e=>setF({...f,upazila:e.target.value})}/></div>
     <div><label className={lbl}>NID *</label><input className={inp} value={f.nid||""} onChange={e=>setF({...f,nid:e.target.value})}/>{errors.nid&&<p className="text-xs text-red-600">{errors.nid}</p>}</div>
     <div><label className={lbl}>{t("Registration নম্বর (নার্স/BMDC/ফিজিও)","Registration no. (nurse/BMDC/physio)")}</label>
      <input className={inp} value={f.registrationNo||""} onChange={e=>setF({...f,registrationNo:e.target.value})}/>{errors.registrationNo&&<p className="text-xs text-red-600">{errors.registrationNo}</p>}</div>
     <div><label className={lbl}>Trade licence (agency/equipment)</label>
      <input className={inp} value={f.tradeLicence||""} onChange={e=>setF({...f,tradeLicence:e.target.value})}/>{errors.tradeLicence&&<p className="text-xs text-red-600">{errors.tradeLicence}</p>}</div>
     <div><label className={lbl}>{t("অভিজ্ঞতা (বছর)","Experience (years)")}</label><input type="number" min="0" className={inp} value={f.experienceYears||""} onChange={e=>setF({...f,experienceYears:e.target.value})}/></div>
     <div><label className={lbl}>{t("লিঙ্গ","Gender")}</label>
      <select className={inp} value={f.gender||""} onChange={e=>setF({...f,gender:e.target.value})}>
       <option value="">{t("বাছাই করুন","Select")}</option><option value="FEMALE">{t("নারী","Female")}</option><option value="MALE">{t("পুরুষ","Male")}</option></select></div>
     <div><label className={lbl}>{t("দক্ষতা","Skills")}</label><input className={inp} placeholder="dressing, stroke, dementia…" value={f.skills||""} onChange={e=>setF({...f,skills:e.target.value})}/></div>
     <div><label className={lbl}>{t("Document expiry","Document expiry")} *</label><input type="date" className={inp} min={tomorrowDhaka()} value={f.documentExpiry||""} onChange={e=>setF({...f,documentExpiry:e.target.value})}/>{errors.documentExpiry&&<p className="text-xs text-red-600">{errors.documentExpiry}</p>}</div>
     <div><label className={lbl}>{t("Registration expiry (নার্স/ডাক্তার/ফিজিও)","Registration expiry (nurse/doctor/physio)")} *</label><input type="date" className={inp} min={tomorrowDhaka()} value={f.registrationExpiry||""} onChange={e=>setF({...f,registrationExpiry:e.target.value})}/>{errors.registrationExpiry&&<p className="text-xs text-red-600">{errors.registrationExpiry}</p>}</div>
    </div>
    <label className="mt-4 flex gap-2 text-sm font-semibold"><input type="checkbox" checked={!!f.consent} onChange={e=>setF({...f,consent:e.target.checked})}/>
     {t("আচরণবিধি, গোপনীয়তা ও safeguarding মেনে চলব; রোগীর ছবি/ভিডিও বা টাকা/OTP চাইব না।","I accept the code of conduct, privacy & safeguarding; I will never ask for patient photos/videos, money or OTP.")}</label>
    {errors.consent&&<p className="text-xs text-red-600">{errors.consent}</p>}
    <button disabled={busy} className="mt-4 w-full rounded-2xl bg-teal-700 py-3.5 font-black text-white disabled:opacity-50">
     {busy?t("পাঠানো হচ্ছে…","Sending…"):t("নিবন্ধন পাঠান — যাচাইয়ের পর approve","Submit registration — approval after verification")}</button>
   </form>
   <aside className="space-y-4 lg:col-span-2">
    <div className="rounded-3xl border bg-white p-5 shadow-sm">
     <h3 className="font-black">{t("আগে নিবন্ধন করেছেন?","Already registered?")}</h3>
     <div className="mt-2 flex gap-2"><input className={inp} placeholder={t("Provider ID / মোবাইল","Provider ID / mobile")} value={lookup} onChange={e=>setLookup(e.target.value)}/>
      <button onClick={async()=>{const q=lookup.startsWith("01")?`phone=${lookup}`:`id=${lookup}`;
        const r=await fetch("/api/home-care/providers?"+q);const j=await r.json();
        if(r.ok){setDash(j);localStorage.setItem("hc-provider-id",j.provider.id);}else setMsg(j.error);}}
       className="shrink-0 rounded-xl bg-teal-700 px-4 font-bold text-white">{t("খুলুন","Open")}</button></div>
    </div>
    <div className="rounded-3xl border bg-white p-5 text-sm text-slate-600 shadow-sm">
     <h3 className="font-black text-slate-900">{t("Scope of practice","Scope of practice")}</h3>
     <p className="mt-1">{t("কেয়ারগিভার: দৈনন্দিন যত্ন ও reminder — ইনজেকশন/IV নয়। নার্স: প্রেসক্রিপশন অনুযায়ী nursing procedure। ডাক্তার: BMDC যাচাইসহ রোগ নির্ণয় ও প্রেসক্রিপশন। ২৪ ঘণ্টা care মানে ২ shift roster — টানা একই ব্যক্তি নয়।","Caregiver: daily care & reminders — no injection/IV. Nurse: prescribed nursing procedures. Doctor: diagnosis & prescription with BMDC verification. 24-hour care means a 2-shift roster — never one person continuously.")}</p>
     <p className="mt-2">{t("প্রথম ৫ ভিজিটে supervisor review; rating কমলে retraining বা suspend।","Supervisor review for first 5 visits; low ratings mean retraining or suspension.")}</p>
    </div>
   </aside>
  </section>
 </main>;
}
