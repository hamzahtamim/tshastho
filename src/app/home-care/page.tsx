"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { tr6, fmtDate6, fmtDateTime6, todayDhaka, tomorrowDhaka, dhakaDateTimeLocalMin, fmtPrice6 } from "@/lib/i18n6";
import { BD_DISTRICTS, HC_SERVICES, HC_SHIFTS, HC_PACKAGES, RED_FLAGS, priceEstimate, serviceOf, isNightTime } from "@/lib/home-care";

const inp="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600";
const lbl="mb-1 block text-xs font-bold text-slate-600";
export default function HomeCarePage(){
 const {locale}=useLanguage() as any;const bn=locale==="bn";
 const t=(b:string,e:string)=>tr6(locale,b,e);
 const [mounted,setMounted]=useState(false);
 const [data,setData]=useState<any>(null);const [loading,setLoading]=useState(true);
 const [f,setF]=useState<any>({service:"CAREGIVER",shift:"SHIFT12",district:"",redFlags:[]});
 const [errors,setErrors]=useState<any>({});const [busy,setBusy]=useState(false);
 const [booking,setBooking]=useState<any>(null);const [provider,setProvider]=useState<any>(null);
 const [logs,setLogs]=useState<any[]>([]);const [history,setHistory]=useState<any[]>([]);
 const [trackPhone,setTrackPhone]=useState("");const [msg,setMsg]=useState("");
 useEffect(()=>{setMounted(true);
  const track=new URLSearchParams(location.search).get("track");
  if(track)loadTrack(track,"");
  const saved=localStorage.getItem("hc-booking");
  if(saved){try{const s=JSON.parse(saved);if(s.id&&s.phone)loadTrack(s.id,s.phone);}catch{}}
  load();
 },[]);
 async function load(){setLoading(true);
  try{const q=new URLSearchParams();if(f.district)q.set("district",f.district);if(f.service)q.set("service",f.service);
   const r=await fetch("/api/home-care?"+q);const j=await r.json();setData(j);}catch{}
  setLoading(false);}
 useEffect(()=>{if(mounted)load();},[f.district,f.service]);
 const rule=useMemo(()=>{const rules=data?.rules||[];return rules.find((r:any)=>r.service===f.service&&r.district===f.district)||rules.find((r:any)=>r.service===f.service&&!r.district);},[data,f]);
 const night=f.timeSlot?isNightTime(f.timeSlot):!!f.night;
 const est=useMemo(()=>priceEstimate(rule,f.service,f.shift,{night}),[rule,f,night]);
 const svc=serviceOf(f.service);
 async function loadTrack(id:string,phone:string){
  const r=await fetch(`/api/home-care/bookings/${id}?${phone?`phone=${encodeURIComponent(phone)}`:`token=${encodeURIComponent(id)}`}`);const j=await r.json();
  if(r.ok){setBooking(j.booking);setProvider(j.provider);setLogs(j.logs||[]);}
 }
 useEffect(()=>{if(!booking||["COMPLETED","CANCELLED","NO_PROVIDER"].includes(booking.status))return;
  const timer=setInterval(()=>loadTrack(booking.id,booking.phone),8000);return ()=>clearInterval(timer);},[booking?.id,booking?.status]);
 async function submit(e:any){e.preventDefault();setBusy(true);setErrors({});setMsg("");
  const r=await fetch("/api/home-care",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(f)});
  const j=await r.json();setBusy(false);
  if(!r.ok){setErrors(j.errors||{});setMsg(j.error||"Error");
   if(j.booking){setBooking(j.booking);localStorage.setItem("hc-booking",JSON.stringify({id:j.booking.id,phone:j.booking.phone}));loadTrack(j.booking.id,j.booking.phone);}
   return;}
  setBooking(j.booking);setProvider(j.provider);
  localStorage.setItem("hc-booking",JSON.stringify({id:j.booking.id,phone:j.booking.phone}));
  setF({service:f.service,shift:f.shift,district:f.district,redFlags:[]});setErrors({}); // form reset — personal tothyo form-e thakbe na
  setMsg(t("বুকিং হয়ে গেছে — উপরে tracking দেখুন।","Booking done — see tracking above."));
  loadTrack(j.booking.id,j.booking.phone);window.scrollTo({top:0,behavior:"smooth"});
 }
 async function act(action:string,extra:any={}){
  const r=await fetch(`/api/home-care/bookings/${booking.id}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,phone:booking.phone,...extra})});
  const j=await r.json();setMsg(j.message||j.error||(j.refund!=null?`Refund due ৳${j.refund}`:"Done"));
  loadTrack(booking.id,booking.phone);
 }
 async function loadHistory(){if(!trackPhone)return;
  const r=await fetch("/api/home-care?phone="+encodeURIComponent(trackPhone));const j=await r.json();setHistory(j.history||[]);}
 if(!mounted)return <main className="mx-auto max-w-6xl px-4 py-10"><div className="h-64 animate-pulse rounded-3xl bg-slate-100"/></main>;
 return <main className="mx-auto max-w-6xl px-4 py-6">
  <section className="rounded-3xl bg-gradient-to-br from-teal-700 via-teal-600 to-emerald-500 p-6 text-white shadow-lg sm:p-10">
   <p className="text-xs font-black uppercase tracking-widest text-teal-100">{t("সারা বাংলাদেশ • ৬৪ জেলা","All Bangladesh • 64 districts")}</p>
   <h1 className="mt-2 text-3xl font-black sm:text-4xl">{t("বাড়িতে যাচাইকৃত হোম কেয়ার","Verified Home Care at Home")}</h1>
   <p className="mt-2 max-w-2xl text-teal-50">{t("হাসপাতালের মানের যত্ন, নিজের ঘরের শান্তিতে — প্রতিটি সেবাদাতা যাচাইকৃত, প্রতিটি টাকার হিসাব পরিষ্কার, প্রতিটি ভিজিট পরিবারের চোখের সামনে।","Hospital-quality care in the peace of home — every provider verified, every taka accounted, every visit visible to family.")}</p>
   <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
    {[t("✓ NID ও registration যাচাই","✓ NID & registration verified"),t("✓ লিখিত care plan","✓ Written care plan"),t("✓ OTP check-in/out","✓ OTP check-in/out"),t("✓ পরিবারের live report","✓ Live family report"),t("✓ লুকানো খরচ নেই","✓ No hidden charges")].map(x=><span key={x} className="rounded-full bg-white/15 px-3 py-1.5">{x}</span>)}
   </div>
   <a href="tel:999" className="mt-5 inline-block rounded-2xl bg-red-600 px-5 py-3 font-black text-white shadow">🚨 {t("জীবনঝুঁকি? আগে 999-এ কল করুন","Life at risk? Call 999 first")}</a>
   <Link href="/home-care/provider" className="ms-2 mt-5 inline-block rounded-2xl bg-white px-5 py-3 font-black text-teal-800">{t("সেবাদাতা হিসেবে যোগ দিন","Join as a provider")}</Link>
  </section>

  <section className="mt-6 grid gap-3 sm:grid-cols-3">
   {[[t("১. বুক করুন","1. Book"),t("সেবা, জেলা, তারিখ ও shift বাছাই করুন — দাম আগেই দেখুন।","Pick service, district, date & shift — see price upfront.")],
     [t("২. যাচাইকৃত সেবাদাতা","2. Verified provider"),t("যোগ্যতা অনুযায়ী matching; জটিল case-এ supervisor assessment।","Matched by qualification; supervisor assessment for complex cases.")],
     [t("৩. Live report","3. Live report"),t("Check-in, checklist, vitals ও পরিবারের report — প্রবাস থেকেও দেখুন।","Check-in, checklist, vitals & family report — even from abroad.")]].map(([a,b])=>
    <div key={a} className="rounded-2xl border bg-white p-4 shadow-sm"><h3 className="font-black text-teal-800">{a}</h3><p className="mt-1 text-sm text-slate-600">{b}</p></div>)}
  </section>

  {booking&&<section className="mt-6 rounded-3xl border-2 border-teal-200 bg-teal-50 p-5">
   <h2 className="text-xl font-black text-teal-900">{t("আপনার বুকিং","Your booking")} {booking.code}</h2>
   <p className="mt-1 text-sm">{t("অবস্থা","Status")}: <b>{booking.status}</b> • {t("মোট","Total")} {fmtPrice6(booking.total)} • {booking.district} • {fmtDate6(booking.date,locale)} {booking.timeSlot||""}</p>
   {provider?<p className="mt-1 text-sm">{t("সেবাদাতা","Provider")}: <b>{provider.name}</b> ({provider.role}) {provider.phone&&<>• <a className="font-bold text-teal-700" href={`tel:${provider.phone}`}>{provider.phone}</a></>}</p>
    :<p className="mt-1 text-sm text-amber-800">{t("Control room যাচাইকৃত সেবাদাতা খুঁজছে — ভুয়া available দেখানো হয় না। জরুরি হলে 999।","Control room is finding a verified provider — we never show fake availability. Emergency: 999.")}</p>}
   {booking.checkInOtp&&<p className="mt-2 rounded-xl bg-white p-3 text-sm">{t("পরিবারের check-in OTP (সেবাদাতা পৌঁছালে বলুন)","Family check-in OTP (tell provider on arrival)")}: <b className="text-lg tracking-widest">{booking.checkInOtp}</b></p>}
   {booking.carePlan&&<p className="mt-2 text-sm"><b>Care plan:</b> {booking.carePlan}</p>}
   {booking.familyReport&&<p className="mt-2 rounded-xl bg-white p-3 text-sm"><b>{t("পরিবারের report","Family report")}:</b> {booking.familyReport}{booking.vitals&&<><br/><b>Vitals:</b> {booking.vitals}</>}</p>}
   <div className="mt-3 space-y-1">{logs.map((l:any)=><p key={l.id} className="text-xs text-slate-600">• {fmtDateTime6(l.createdAt,locale)} — <b>{l.status}</b> {l.note||""} {l.vitals?`• ${l.vitals}`:""}</p>)}</div>
   <div className="mt-4 flex flex-wrap gap-2">
    {!["COMPLETED","CANCELLED"].includes(booking.status)&&<button onClick={()=>{if(confirm(t("বুকিং বাতিল করবেন?","Cancel booking?")))act("cancel");}} className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white">{t("বাতিল করুন","Cancel")}</button>}
    {booking.status==="COMPLETED"&&[5,4,3,2,1].map(n=><button key={n} onClick={()=>act("rate",{rating:n})} className="rounded-xl bg-amber-400 px-3 py-2 text-sm font-black">{"★".repeat(n)}</button>)}
    <button onClick={()=>{const note=prompt(t("Incident/complaint লিখুন","Describe incident/complaint"));if(note)act("incident",{note,severity:"NORMAL"});}} className="rounded-xl border border-red-300 bg-white px-4 py-2 text-sm font-bold text-red-700">{t("অভিযোগ / Incident","Complaint / Incident")}</button>
    <button onClick={()=>{navigator.clipboard?.writeText(location.origin+"/home-care?track="+booking.shareToken);setMsg(t("Share link copy হয়েছে","Share link copied"));}} className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white">{t("পরিবারের share link","Family share link")}</button>
   </div>
  </section>}
  {msg&&<p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">{msg}</p>}

  <section className="mt-6 grid gap-6 lg:grid-cols-5">
   <form onSubmit={submit} className="rounded-3xl border bg-white p-5 shadow-sm lg:col-span-3">
    <h2 className="text-xl font-black">{t("সেবা বুক করুন","Book a service")}</h2>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
     <div><label className={lbl}>{t("সেবা","Service")} *</label>
      <select className={inp} value={f.service} onChange={e=>{const svc=serviceOf(e.target.value);setF({...f,service:e.target.value,shift:svc?.unit==="VISIT"?"VISIT":(f.shift==="VISIT"?"SHIFT12":f.shift)});}}>
       {HC_SERVICES.map(s=><option key={s.id} value={s.id}>{tr6(locale,s.bn,s.en)} — {fmtPrice6(s.price)}</option>)}</select>
      {errors.service&&<p className="text-xs text-red-600">{errors.service}</p>}</div>
     <div><label className={lbl}>Shift *</label>
      <select className={inp} value={f.shift} onChange={e=>setF({...f,shift:e.target.value})}>
       {HC_SHIFTS.filter(s=>serviceOf(f.service)?.unit!=="VISIT"||s.id==="VISIT").map(s=><option key={s.id} value={s.id}>{tr6(locale,s.bn,s.en)}</option>)}</select></div>
     <div><label className={lbl}>{t("রোগীর নাম","Patient name")} *</label>
      <input className={inp} value={f.patientName||""} onChange={e=>setF({...f,patientName:e.target.value})}/>
      {errors.patientName&&<p className="text-xs text-red-600">{errors.patientName}</p>}</div>
     <div><label className={lbl}>{t("মোবাইল","Mobile")} *</label>
      <input className={inp} inputMode="tel" placeholder="01XXXXXXXXX" value={f.phone||""} onChange={e=>setF({...f,phone:e.target.value})}/>
      {errors.phone&&<p className="text-xs text-red-600">{errors.phone}</p>}</div>
     <div><label className={lbl}>{t("কার জন্য","For whom")}</label>
      <select className={inp} value={f.relation||"SELF"} onChange={e=>setF({...f,relation:e.target.value})}>
       <option value="SELF">{t("নিজে","Myself")}</option><option value="PARENT">{t("বাবা-মা","Parent")}</option>
       <option value="CHILD">{t("সন্তান","Child")}</option><option value="OTHER">{t("অন্য","Other")}</option></select></div>
     <div><label className={lbl}>{t("জেলা","District")} *</label>
      <select className={inp} value={f.district} onChange={e=>setF({...f,district:e.target.value})}>
       <option value="">{t("জেলা বাছাই করুন","Select district")}</option>
       {BD_DISTRICTS.map(d=><option key={d}>{d}</option>)}</select>
      {errors.district&&<p className="text-xs text-red-600">{errors.district}</p>}</div>
     <div><label className={lbl}>{t("উপজেলা / এলাকা","Upazila / Area")}</label>
      <input className={inp} value={f.upazila||""} onChange={e=>setF({...f,upazila:e.target.value})}/></div>
     <div><label className={lbl}>{t("তারিখ","Date")} *</label>
      <input type="date" className={inp} min={todayDhaka()} value={f.date||""} onChange={e=>setF({...f,date:e.target.value})}/>
      {errors.date&&<p className="text-xs text-red-600">{errors.date}</p>}</div>
     <div><label className={lbl}>{t("সময়","Time")}</label>
      <input type="time" className={inp} value={f.timeSlot||""} onChange={e=>setF({...f,timeSlot:e.target.value})}/>
      {errors.timeSlot&&<p className="text-xs text-red-600">{errors.timeSlot}</p>}
      {f.timeSlot&&<p className="text-xs text-slate-500">{night?t("রাতের shift (+২০%) প্রযোজ্য","Night shift (+20%) applies"):t("দিনের shift","Day shift")}</p>}</div>
     <div><label className={lbl}>{t("সেবাদাতার পছন্দ","Provider preference")}</label>
      <select className={inp} value={f.genderPreference||"ANY"} onChange={e=>setF({...f,genderPreference:e.target.value})}>
       <option value="ANY">{t("যেকোনো","Any")}</option><option value="FEMALE">{t("নারী","Female")}</option><option value="MALE">{t("পুরুষ","Male")}</option></select></div>
     <div className="sm:col-span-2"><label className={lbl}>{t("বাড়ির ঠিকানা ও landmark","Home address & landmark")} *</label>
      <input className={inp} value={f.address||""} onChange={e=>setF({...f,address:e.target.value})}/>
      {errors.address&&<p className="text-xs text-red-600">{errors.address}</p>}</div>
     <div className="sm:col-span-2"><label className={lbl}>{t("রোগীর অবস্থা / বিশেষ প্রয়োজন","Condition / special needs")}</label>
      <textarea className={inp} rows={2} value={f.conditionNote||""} onChange={e=>setF({...f,conditionNote:e.target.value})}/></div>
     <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" disabled={!!f.timeSlot} checked={night} onChange={e=>setF({...f,night:e.target.checked})}/>{t("রাতের shift (+২০%)","Night shift (+20%)")}{f.timeSlot&&<span className="text-xs text-slate-500">{t("(সময় অনুযায়ী auto)","(auto from time)")}</span>}</label>
    </div>
    <div className="mt-4 rounded-2xl bg-red-50 p-4">
     <p className="text-sm font-black text-red-800">{t("জরুরি লক্ষণ আছে কি? থাকলে আগে 999","Any emergency signs? If yes, call 999 first")}</p>
     <div className="mt-2 flex flex-wrap gap-2">{RED_FLAGS.map(r=>
      <label key={r.id} className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold">
       <input type="checkbox" checked={f.redFlags.includes(r.id)} onChange={e=>setF({...f,redFlags:e.target.checked?[...f.redFlags,r.id]:f.redFlags.filter((x:string)=>x!==r.id)})}/>{tr6(locale,r.bn,r.en)}</label>)}
     </div>
     {f.redFlags.length>0&&<><a href="tel:999" className="mt-3 inline-block rounded-xl bg-red-600 px-4 py-2 font-black text-white">🚨 999</a>
      <label className="ms-3 text-xs font-bold"><input type="checkbox" checked={!!f.redFlagAck} onChange={e=>setF({...f,redFlagAck:e.target.checked})}/> {t("999-এ কল করেছি / জরুরি ব্যবস্থা নিয়েছি","I called 999 / took emergency action")}</label></>}
     {errors.redFlags&&<p className="mt-1 text-xs font-bold text-red-700">{errors.redFlags}</p>}
    </div>
    <button type="button" onClick={()=>{setF({service:"CAREGIVER",shift:"SHIFT12",district:"",redFlags:[]});setErrors({});setMsg("");}} className="mt-5 w-full rounded-2xl border py-2.5 text-sm font-bold">{t("ফর্ম মুছে নতুন করে শুরু করুন","Clear form & start again")}</button>
    <button disabled={busy} className="mt-3 w-full rounded-2xl bg-teal-700 py-3.5 font-black text-white disabled:opacity-50">
     {busy?t("পাঠানো হচ্ছে…","Sending…"):t(`বুকিং নিশ্চিত করুন — মোট ৳${est.total}`,`Confirm booking — total ৳${est.total}`)}</button>
    <p className="mt-2 text-center text-xs text-slate-500">{t("Home Care জরুরি সেবা নয়। Tee/সেবাদাতা রোগ নির্ণয় বা প্রেসক্রিপশন দেবেন না — সেটি চিকিৎসকের কাজ।","Home Care is not an emergency service. Tee/providers do not diagnose or prescribe — that is the doctor's job.")}</p>
   </form>

   <aside className="space-y-4 lg:col-span-2">
    <div className="rounded-3xl border bg-white p-5 shadow-sm">
     <h3 className="font-black">{svc?(tr6(locale,svc.bn,svc.en)):""}</h3>
     {svc&&<div className="mt-2 space-y-1 text-sm text-slate-600">
      <p><b>{t("কে আসবেন","Who comes")}:</b> {tr6(locale,svc.whoBn,svc.whoEn)}</p>
      <p><b>{t("কী করবেন","Will do")}:</b> {tr6(locale,svc.doBn,svc.doEn)}</p>
      <p><b>{t("কী করবেন না","Will not do")}:</b> {tr6(locale,svc.notBn,svc.notEn)}</p></div>}
     <div className="mt-4 space-y-1 border-t pt-3 text-sm">
      <p className="flex justify-between"><span>{t("সেবা ফি","Service fee")}</span><b>{fmtPrice6(est.serviceFee)}</b></p>
      <p className="flex justify-between"><span>{t("যাতায়াত","Travel")}</span><b>{fmtPrice6(est.travelFee)}</b></p>
      {est.nightSurcharge>0&&<p className="flex justify-between"><span>{t("রাতের surcharge","Night surcharge")}</span><b>{fmtPrice6(est.nightSurcharge)}</b></p>}
      <p className="flex justify-between border-t pt-2 text-base"><span>{t("মোট","Total")}</span><b className="text-teal-800">{fmtPrice6(est.total)}</b></p>
      <p className="text-xs text-slate-500">{t(`সেবাদাতা পাবেন ৳${est.providerPayable} • Tshastho commission ৳${est.commission} (${est.commissionRate}%) — সব আলাদা লাইনে। বাতিল: সেবাদাতা রওনা হওয়ার আগে full refund, পরে ৫০%।`,`Provider receives ৳${est.providerPayable} • Tshastho commission ৳${est.commission} (${est.commissionRate}%) — all in separate lines. Cancellation: full refund before provider departs, 50% after.`)}</p>
     </div>
    </div>
    <div className="rounded-3xl border bg-white p-5 shadow-sm">
     <h3 className="font-black">{t("যাচাইকৃত সেবাদাতা","Verified providers")} {f.district?`— ${f.district}`:""}</h3>
     {loading?<div className="mt-3 h-16 animate-pulse rounded-xl bg-slate-100"/>
      :data?.providers?.length?data.providers.map((p:any)=>
       <div key={p.id} className="mt-2 rounded-xl bg-teal-50 p-3 text-sm"><b>{p.name}</b> • {p.role} • {p.district}{p.upazila?`, ${p.upazila}`:""}
        <br/><span className="text-slate-600">{t("অভিজ্ঞতা","Experience")} {p.experienceYears||0} {t("বছর","yrs")} • ★ {p.rating||"—"} {p.skills?`• ${p.skills}`:""}</span></div>)
      :<p className="mt-2 text-sm text-slate-600">{t("এই জেলায় এখন online যাচাইকৃত সেবাদাতা নেই — বুকিং দিলে control room ফোনে ব্যবস্থা করবে। ভুয়া available দেখানো হয় না।","No verified provider online in this district right now — book and the control room will arrange by phone. We never show fake availability.")}</p>}
    </div>
    <div className="rounded-3xl border bg-white p-5 shadow-sm">
     <h3 className="font-black">{t("আমার বুকিং","My bookings")}</h3>
     <div className="mt-2 flex gap-2"><input className={inp} placeholder={t("মোবাইল নম্বর","Mobile number")} value={trackPhone} onChange={e=>setTrackPhone(e.target.value)}/>
      <button onClick={loadHistory} className="shrink-0 rounded-xl bg-teal-700 px-4 font-bold text-white">{t("খুঁজুন","Find")}</button></div>
     {history.map((h:any)=><button key={h.id} onClick={()=>loadTrack(h.id,trackPhone)} className="mt-2 block w-full rounded-xl bg-slate-50 p-3 text-left text-sm">
      <b>{h.code}</b> • {h.service} • {h.status} • {fmtPrice6(h.total)} • {fmtDate6(h.date,locale)}</button>)}
    </div>
   </aside>
  </section>

  <section className="mt-8">
   <h2 className="text-2xl font-black">{t("সব সেবা ও দাম","All services & prices")}</h2>
   <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
    {HC_SERVICES.map(s=><button key={s.id} onClick={()=>{setF({...f,service:s.id});scrollTo({top:600,behavior:"smooth"});}} className="rounded-2xl border bg-white p-4 text-left shadow-sm hover:border-teal-500">
     <p className="font-black text-teal-900">{tr6(locale,s.bn,s.en)}</p>
     <p className="mt-1 text-sm text-slate-600">{tr6(locale,s.doBn,s.doEn)}</p>
     <p className="mt-2 font-black">{fmtPrice6(s.price)} <span className="text-xs font-semibold text-slate-500">/ {s.unit==="VISIT"?t("ভিজিট","visit"):s.unit==="DAY"?t("দিন","day"):t("১২ ঘণ্টা","12 hrs")}</span></p>
    </button>)}
   </div>
   <h2 className="mt-8 text-2xl font-black">{t("বিশেষ প্যাকেজ","Special packages")}</h2>
   <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
    {HC_PACKAGES.map(p=><div key={p.id} className="rounded-2xl bg-gradient-to-br from-teal-700 to-emerald-600 p-4 text-white">
     <p className="font-black">{tr6(locale,p.bn,p.en)}</p><p className="mt-1 text-sm text-teal-50">{tr6(locale,p.descBn,p.descEn)}</p></div>)}
   </div>
   <div className="mt-8 rounded-3xl border bg-white p-5 text-sm text-slate-600">
    <h3 className="font-black text-slate-900">{t("নিরাপত্তা প্রতিশ্রুতি","Safety promise")}</h3>
    <p className="mt-1">{t("প্রতিটি সেবাদাতার NID, ছবি, শিক্ষা/registration ও reference যাচাই হয়; document expiry হলে auto-offline। সেবাদাতা কখনো টাকা, গহনা, ব্যাংক তথ্য বা OTP চাইবেন না। রোগীর ছবি/ভিডিও সামাজিক মাধ্যমে দেওয়া সম্পূর্ণ নিষিদ্ধ। অভিযোগে তাৎক্ষণিক suspend ও তদন্ত।","Every provider's NID, photo, education/registration and references are verified; expired documents auto-offline them. Providers never ask for money, jewellery, bank details or OTP. Patient photos/videos on social media are strictly forbidden. Complaints trigger immediate suspension & investigation.")}</p>
    <p className="mt-2 flex flex-wrap gap-3 font-bold text-teal-800">
     <Link href="/doctors">{t("ডাক্তার","Doctors")}</Link><Link href="/diagnostics">{t("ডায়াগনস্টিক","Diagnostics")}</Link>
     <Link href="/medicines">{t("ফার্মেসি","Pharmacy")}</Link><Link href="/ambulance">{t("অ্যাম্বুলেন্স","Ambulance")}</Link>
     <Link href="/blood-bank">{t("ব্লাড ব্যাংক","Blood Bank")}</Link><a href="tel:999" className="text-red-700">999</a></p>
   </div>
  </section>
 </main>;
}
