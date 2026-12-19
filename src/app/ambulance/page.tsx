"use client";
import{useEffect,useMemo,useRef,useState}from"react";
import Link from"next/link";
import{BD_DISTRICTS,AMB_TYPES,STATUS_LABEL,TRIP_FLOW,bdt,fareEstimate,validateBooking,bookingCode,SEARCH_ESCALATE_SEC,DISTRICT_COORDS,roadKm,nearestDistrict,etaMinutes,mapsLink}from"@/lib/ambulance";
import{useLanguage}from"@/i18n/LanguageProvider";
import { tr6, fmtDate6, fmtDateTime6, todayDhaka, tomorrowDhaka, dhakaDateTimeLocalMin } from "@/lib/i18n6";

export default function Page(){
 const{locale}=useLanguage() as any;const bn=locale==="bn";
 const T=(b:string,e:string)=>tr6(locale,b,e);
 const[f,setF]=useState<any>({type:"BASIC",pickupDistrict:"",destinationDistrict:"",distanceKm:""});
 const[vehicles,setVehicles]=useState<any[]>([]);const[rules,setRules]=useState<any[]>([]);
 const[errors,setErrors]=useState<any>({});const[msg,setMsg]=useState("");
 const[step,setStep]=useState<"form"|"confirm"|"track">("form");
 const[booking,setBooking]=useState<any>(null);const[logs,setLogs]=useState<any[]>([]);
 const[busy,setBusy]=useState(false);const[elapsed,setElapsed]=useState(0);
 const timer=useRef<any>(null);
 const[mounted,setMounted]=useState(false);
 const[gpsBusy,setGpsBusy]=useState(false);const[history,setHistory]=useState<any[]>([]);const[histPhone,setHistPhone]=useState("");const[loadingVeh,setLoadingVeh]=useState(false);
 useEffect(()=>{setMounted(true);},[]);

 const rule=useMemo(()=>rules.find((r:any)=>r.type===f.type&&r.district===f.pickupDistrict)||rules.find((r:any)=>r.type===f.type&&!r.district),[rules,f.type,f.pickupDistrict]);
 const est=useMemo(()=>fareEstimate(rule,Number(f.distanceKm)||0,f.type),[rule,f.distanceKm,f.type]);

 const load=()=>{if(!f.pickupDistrict)return;setLoadingVeh(true);fetch(`/api/ambulance/requests?district=${encodeURIComponent(f.pickupDistrict)}&type=${f.type}`).then(r=>r.json()).then(d=>{setVehicles(d.vehicles||[]);setRules(d.rules||[]);}).catch(()=>{}).finally(()=>setLoadingVeh(false));};
 useEffect(load,[f.pickupDistrict,f.type]);
 useEffect(()=>{fetch(`/api/ambulance/requests?type=BASIC`).then(r=>r.json()).then(d=>setRules(d.rules||[])).catch(()=>{});},[]);

 const poll=async(id:string)=>{try{const r=await fetch(`/api/ambulance/requests/${id}`);const d=await r.json();if(r.ok){setBooking(d.request);setLogs(d.logs||[]);}}catch{}};
 const loadHistory=async()=>{try{const ids:string[]=JSON.parse(localStorage.getItem("amb-booking-ids")||"[]");
   const rows=await Promise.all(ids.slice(0,10).map(async id=>{try{const r=await fetch(`/api/ambulance/requests/${id}`);const d=await r.json();return r.ok?d.request:null;}catch{return null;}}));
   setHistory(rows.filter(Boolean));}catch{}};
 useEffect(()=>{
  const q=new URLSearchParams(window.location.search);const track=q.get("track")||localStorage.getItem("amb-booking-id");
  if(track){setStep("track");poll(track);}
  loadHistory();
 },[]);
 useEffect(()=>{
  if(step!=="track"||!booking?.id)return;
  timer.current=setInterval(()=>{poll(booking.id);setElapsed(Math.floor((Date.now()-new Date(booking.createdAt).getTime())/1000));},5000);
  setElapsed(Math.floor((Date.now()-new Date(booking.createdAt).getTime())/1000));
  return()=>clearInterval(timer.current);
 },[step,booking?.id,booking?.createdAt]);

 const toConfirm=()=>{const e=validateBooking(f);setErrors(e);setMsg("");
  if(Object.keys(e).length){setMsg(T("লাল ঘরগুলো ঠিক করুন","Please fix the highlighted fields"));return;}
  setStep("confirm");window.scrollTo({top:0,behavior:"smooth"});};
 const submit=async()=>{setBusy(true);setMsg("");
  try{const r=await fetch("/api/ambulance/requests",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(f)});
   const d=await r.json();
   if(d.request){localStorage.setItem("amb-booking-id",d.request.id);try{const ids=JSON.parse(localStorage.getItem("amb-booking-ids")||"[]");localStorage.setItem("amb-booking-ids",JSON.stringify([d.request.id,...ids.filter((x:string)=>x!==d.request.id)].slice(0,10)));}catch{} loadHistory();setBooking(d.request);setStep("track");poll(d.request.id);
    if(d.duplicate)setMsg(T("আপনার সক্রিয় বুকিংটাই দেখাচ্ছি — নতুন বুকিং বানানো হয়নি।","Showing your existing active booking — no duplicate created."));}
   else{setErrors(d.errors||{});setMsg(d.error||"Error");setStep("form");}
  }catch{setMsg(T("নেটওয়ার্ক সমস্যা — আবার চেষ্টা করুন বা 999 কল করুন","Network problem — retry or call 999"));}
  setBusy(false);};
 const cancel=async()=>{if(!booking||!confirm(T("বুকিং বাতিল করবেন?","Cancel this booking?")))return;
  const r=await fetch(`/api/ambulance/requests/${booking.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"cancel",phone:booking.phone,shareToken:booking.shareToken})});
  const d=await r.json();if(r.ok){setBooking(d.request);localStorage.removeItem("amb-booking-id");}else setMsg(d.error||"Error");};
 const rate=async(n:number)=>{const r=await fetch(`/api/ambulance/requests/${booking.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"rate",rating:n,phone:booking.phone})});
  const d=await r.json();if(r.ok)setBooking(d.request);};
 const newBooking=()=>{localStorage.removeItem("amb-booking-id");setBooking(null);setStep("form");setMsg("");setErrors({});setF({type:"BASIC",pickupDistrict:"",destinationDistrict:"",distanceKm:""});}; // form reset — ager patient-er tothyo thakbe na

 const useGps=()=>{if(!navigator.geolocation){setMsg(T("এই device-এ GPS নেই — ঠিকানা লিখুন","GPS not available — type the address"));return;}
  setGpsBusy(true);
  navigator.geolocation.getCurrentPosition(pos=>{const{latitude:lat,longitude:lng}=pos.coords;const near=nearestDistrict(lat,lng);
   setF((x:any)=>{const next={...x,pickupLat:lat,pickupLng:lng,pickupDistrict:x.pickupDistrict||near.district};
    const dest=DISTRICT_COORDS[next.destinationDistrict||next.pickupDistrict];
    if(dest&&next.destinationDistrict)next.distanceKm=String(roadKm(lat,lng,dest[0],dest[1]));
    return next;});
   setMsg(T(`📍 Location পেয়েছি — কাছের জেলা ${near.district}। Pickup ঠিকানায় বাসা/ল্যান্ডমার্ক লিখুন।`,`📍 Location found — nearest district ${near.district}. Add house/landmark in pickup address.`));
   setGpsBusy(false);},
  ()=>{setMsg(T("Location permission পাওয়া যায়নি — ঠিকানা লিখে বুকিং করুন, সমস্যা নেই।","Location permission denied — just type the address."));setGpsBusy(false);},
  {enableHighAccuracy:true,timeout:12000});};
 const autoDistance=(destDistrict:string,pickupDistrict=f.pickupDistrict)=>{const dest=DISTRICT_COORDS[destDistrict];if(!dest||!destDistrict||destDistrict===pickupDistrict)return;
  // Manual distance likhe thakle overwrite hobe na; auto distance holei recalc hobe
  if(f.distanceKm&&!f.distanceAuto)return;
  if(f.pickupLat&&f.pickupLng)setF((x:any)=>({...x,distanceKm:String(roadKm(x.pickupLat,x.pickupLng,dest[0],dest[1])),distanceAuto:true}));
  else{const from=DISTRICT_COORDS[pickupDistrict];if(from)setF((x:any)=>({...x,distanceKm:String(roadKm(from[0],from[1],dest[0],dest[1])),distanceAuto:true}));}};
 const searchHistory=async()=>{if(!/^01[3-9]\d{8}$/.test(histPhone.replace(/[\s-]/g,""))){setMsg(T("সঠিক ১১ ডিজিটের মোবাইল দিন","Enter a valid 11-digit mobile"));return;}
  const r=await fetch(`/api/ambulance/requests?phone=${encodeURIComponent(histPhone)}`);const d=await r.json();
  setHistory(d.history||[]);if(!(d.history||[]).length)setMsg(T("এই নম্বরে আগের বুকিং পাওয়া যায়নি","No previous booking found for this number"));};
 const inp="w-full rounded-xl border px-3 py-2.5 bg-white";
 const lbl="block text-sm font-semibold mb-1";
 const Err=({k}:{k:string})=>errors[k]?<p className="text-sm text-red-600 mt-1">{errors[k]}</p>:null;
 const typeInfo=AMB_TYPES.find(t=>t.id===(booking?.type||f.type));

 if(!mounted)return <main className="mx-auto max-w-6xl px-4 py-8" aria-busy="true"><div className="h-16 animate-pulse rounded-2xl bg-red-100"/><div className="mt-6 h-10 w-64 animate-pulse rounded-xl bg-gray-200"/><div className="mt-4 grid gap-6 lg:grid-cols-5"><div className="h-96 animate-pulse rounded-3xl bg-gray-100 lg:col-span-3"/><div className="h-96 animate-pulse rounded-3xl bg-gray-100 lg:col-span-2"/></div></main>;
 return <main className="mx-auto max-w-6xl px-4 py-6 md:py-10">
  <a href="tel:999" className="block rounded-2xl bg-red-600 p-4 text-center text-lg md:text-xl font-bold text-white shadow-lg shadow-red-600/30">🚨 {T("জীবনঝুঁকি হলে আগে 999 কল করুন — অনলাইন বুকিংয়ের জন্য অপেক্ষা করবেন না","Life at risk? Call 999 first — do not wait for online booking")}</a>
  <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
   <div><h1 className="text-3xl md:text-4xl font-black">{T("অ্যাম্বুলেন্স বুকিং","Ambulance Booking")}</h1>
   <p className="text-gray-600 mt-1">{T("সারা বাংলাদেশের ৬৪ জেলায় verified provider ও hospital fleet। ভাড়া আগেই পরিষ্কার — কোনো লুকানো খরচ নেই।","Verified providers & hospital fleets across all 64 districts. Fare shown upfront — no hidden cost.")}</p></div>
   <div className="flex gap-2">
    <Link href="/ambulance/provider" className="rounded-full border border-teal-600 px-4 py-2 text-sm font-bold text-teal-700">{T("Provider / Hospital Fleet","Provider / Hospital Fleet")}</Link>
   </div>
  </div>
  {msg&&<p className="mt-4 rounded-xl bg-amber-50 border border-amber-200 p-3 font-semibold text-amber-900">{msg}</p>}
  {step==="form"&&<section className="mt-6 overflow-hidden rounded-3xl bg-gradient-to-br from-teal-700 via-teal-600 to-emerald-500 p-5 md:p-7 text-white shadow-lg shadow-teal-600/25">
   <div className="grid gap-4 md:grid-cols-3">
    {[["1️⃣",T("বুকিং করুন","Book"),T("জেলা, ঠিকানা ও ধরন বাছাই — ভাড়া আগেই দেখুন","District, address & type — fare shown upfront")],
      ["2️⃣",T("Verified ambulance","Verified ambulance"),T("Licence যাচাই করা provider/hospital fleet assign হবে","A licence-verified provider or hospital fleet is assigned")],
      ["3️⃣",T("Live tracking","Live tracking"),T("Driver-এর নাম, নম্বর ও location — বুকিং ID দিয়ে যেকোনো সময়","Driver name, number & location — anytime with booking ID")]].map(([n,t,d]:any)=>
     <div key={t} className="rounded-2xl bg-white/10 p-4 backdrop-blur"><p className="text-2xl">{n}</p><p className="mt-1 font-black">{t}</p><p className="text-sm text-teal-50">{d}</p></div>)}
   </div>
   <p className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
    <span className="rounded-full bg-white/15 px-3 py-1">✓ {T("৬৪ জেলা","64 districts")}</span>
    <span className="rounded-full bg-white/15 px-3 py-1">✓ {T("৭ ধরনের ambulance","7 ambulance types")}</span>
    <span className="rounded-full bg-white/15 px-3 py-1">✓ {T("লুকানো খরচ নেই","No hidden cost")}</span>
    <span className="rounded-full bg-white/15 px-3 py-1">✓ {T("বুকিংয়ে টাকা কাটে না","No charge on booking")}</span>
   </p>
  </section>}

  {step==="track"&&booking?(
   <section className="mt-6 rounded-3xl border bg-white p-5 md:p-7 shadow-sm">
    <div className="flex flex-wrap justify-between gap-3">
     <div><p className="text-sm text-gray-500">{T("বুকিং আইডি","Booking ID")}</p><p className="text-2xl font-black">{booking.code||bookingCode(booking.id)}</p></div>
     <div className="text-right"><p className="text-sm text-gray-500">{T("আনুমানিক ভাড়া","Estimated fare")}</p><p className="text-2xl font-black text-teal-700">{bdt(booking.estimatedFare)}</p></div>
    </div>
    <p className="mt-3 text-lg font-bold">{(STATUS_LABEL[booking.status]?tr6(locale,STATUS_LABEL[booking.status].bn,STATUS_LABEL[booking.status].en):booking.status)}</p>
    <p className="text-gray-600">{booking.patientName} · {booking.phone} · {booking.pickupAddress}, {booking.pickupDistrict} → {booking.destination} · {tr6(locale,typeInfo?.bn||"",typeInfo?.en||"")} · {booking.distanceKm} km{booking.scheduledAt&&<> · 🕐 {fmtDateTime6(booking.scheduledAt,locale)}</>}</p>
    <ol className="mt-5 grid grid-cols-4 md:grid-cols-8 gap-1 text-center">
     {TRIP_FLOW.map((s,i)=>{const cur=TRIP_FLOW.indexOf(booking.status);const done=cur>=i&&cur>=0;
      return <li key={s} className={`rounded-lg px-1 py-2 text-[11px] font-semibold ${done?"bg-teal-600 text-white":"bg-gray-100 text-gray-500"}`}>{(STATUS_LABEL[s]?tr6(locale,STATUS_LABEL[s].bn,STATUS_LABEL[s].en):s)}</li>;})}
    </ol>
    {booking.status==="SEARCHING"&&<div className="mt-5 rounded-2xl bg-amber-50 border border-amber-200 p-4">
     <p className="font-bold">⏳ {T(`Control room খুঁজছে… ${elapsed} সেকেন্ড` ,`Control room is searching… ${elapsed}s`)}</p>
     <p className="text-sm mt-1">{T("Verified ambulance online পেলেই এখানে driver-এর নাম ও নম্বর দেখা যাবে। এই পেজ বন্ধ করলেও বুকিং থাকবে — আবার এই পেজে এলেই tracking দেখা যাবে।","As soon as a verified ambulance accepts, driver name & number will appear here. Your booking is saved even if you close this page.")}</p>
     {elapsed>=SEARCH_ESCALATE_SEC&&<a href="tel:999" className="mt-3 block rounded-xl bg-red-600 py-3 text-center font-bold text-white">🚨 {T("দেরি হচ্ছে — এখনই 999 কল করুন","Taking long — call 999 now")}</a>}
    </div>}
    {booking.status==="NO_PROVIDER"&&<div className="mt-5 rounded-2xl bg-red-50 border border-red-200 p-4">
     <p className="font-bold">{T("এই মুহূর্তে verified ambulance পাওয়া যায়নি। Control room আপনার নম্বরে কল করে ব্যবস্থা করবে।","No verified ambulance found right now. The control room will call your number to arrange one.")}</p>
     <a href="tel:999" className="mt-3 block rounded-xl bg-red-600 py-3 text-center font-bold text-white">🚨 999 {T("কল করুন","Call now")}</a>
    </div>}
    {booking.vehicle&&<div className="mt-5 rounded-2xl bg-teal-50 border border-teal-200 p-4">
     <p className="font-bold">🚑 {booking.vehicle.regNo} · {booking.vehicle.type}</p>
     <p className="text-sm">{booking.vehicle.equipment||""}</p>
     {booking.vehicle.driverName&&<p className="mt-1">{T("Driver","Driver")}: <b>{booking.vehicle.driverName}</b>{booking.vehicle.driverPhone&&<> · <a className="font-bold text-teal-700" href={`tel:${booking.vehicle.driverPhone}`}>{booking.vehicle.driverPhone}</a></>}</p>}
     {booking.vehicle.lat&&booking.vehicle.lng&&<p className="mt-2 text-sm"><a target="_blank" rel="noreferrer" className="font-bold text-teal-700 underline" href={mapsLink(booking.vehicle.lat,booking.vehicle.lng)}>📍 {T("Ambulance-এর live location দেখুন","See ambulance live location")}</a>{booking.pickupLat&&<> · {T("আনুমানিক পৌঁছাতে","ETA")} ~{etaMinutes(roadKm(booking.vehicle.lat,booking.vehicle.lng,booking.pickupLat,booking.pickupLng))} {T("মিনিট","min")}</>}</p>}
    </div>}
    {logs.length>0&&<div className="mt-5"><h3 className="font-bold">{T("আপডেট","Updates")}</h3>
     <ul className="mt-2 space-y-1 text-sm text-gray-600">{logs.map((l:any)=><li key={l.id}>• {(STATUS_LABEL[l.status]?tr6(locale,STATUS_LABEL[l.status].bn,STATUS_LABEL[l.status].en):l.status)}{l.note?` — ${l.note}`:""} <span className="text-gray-400">({fmtDateTime6(l.createdAt,locale)})</span></li>)}</ul></div>}
    <div className="mt-6 flex flex-wrap gap-2">
     {!["COMPLETED","CANCELLED"].includes(booking.status)&&<button onClick={cancel} className="rounded-full border border-red-300 px-5 py-2.5 font-bold text-red-700">{T("বুকিং বাতিল করুন","Cancel booking")}</button>}
     <button onClick={()=>{navigator.clipboard?.writeText(window.location.origin+"/ambulance?track="+booking.id);setMsg(T("Tracking link copy হয়েছে","Tracking link copied"));}} className="rounded-full border px-5 py-2.5 font-bold">{T("Tracking link share করুন","Share tracking link")}</button>
     <button onClick={newBooking} className="rounded-full bg-teal-600 px-5 py-2.5 font-bold text-white">{T("নতুন বুকিং","New booking")}</button>
    </div>
    {booking.status==="COMPLETED"&&<div className="mt-5"><p className="font-bold">{T("সেবা কেমন ছিল?","How was the service?")}</p>
     <div className="flex gap-1 mt-1">{[1,2,3,4,5].map(n=><button key={n} onClick={()=>rate(n)} className={`text-3xl ${(booking.rating||0)>=n?"text-amber-500":"text-gray-300"}`}>★</button>)}</div></div>}
   </section>
  ):step==="confirm"?(
   <section className="mt-6 mx-auto max-w-2xl rounded-3xl border bg-white p-5 md:p-7 shadow-sm">
    <h2 className="text-2xl font-black">{T("বুকিং নিশ্চিত করুন","Confirm booking")}</h2>
    <dl className="mt-4 space-y-2 text-[15px]">
     <div className="flex justify-between gap-4"><dt className="text-gray-500">{T("রোগী","Patient")}</dt><dd className="font-semibold text-right">{f.patientName} · {f.phone}</dd></div>
     <div className="flex justify-between gap-4"><dt className="text-gray-500">Pickup</dt><dd className="font-semibold text-right">{f.pickupAddress}, {f.pickupDistrict}</dd></div>
     <div className="flex justify-between gap-4"><dt className="text-gray-500">{T("গন্তব্য","Destination")}</dt><dd className="font-semibold text-right">{f.destination}{f.destinationDistrict?`, ${f.destinationDistrict}`:""}</dd></div>
     <div className="flex justify-between gap-4"><dt className="text-gray-500">{T("ধরন","Type")}</dt><dd className="font-semibold text-right">{tr6(locale,typeInfo?.bn||"",typeInfo?.en||"")} ({typeInfo?.equip})</dd></div>
     <div className="flex justify-between gap-4"><dt className="text-gray-500">{T("দূরত্ব","Distance")}</dt><dd className="font-semibold">{f.distanceKm} km</dd></div>
     <div className="flex justify-between gap-4"><dt className="text-gray-500">{T("সময়","Time")}</dt><dd className="font-semibold">{f.scheduledAt?fmtDateTime6(f.scheduledAt,locale):T("এখনই","Now")}</dd></div>
    </dl>
    <div className="mt-4 rounded-2xl bg-teal-50 p-4 space-y-1">
     <p className="flex justify-between"><span>{T("বেস ভাড়া","Base fare")} ({est.includedKm} km {T("সহ","included")})</span><b>{bdt(est.baseFare)}</b></p>
     <p className="flex justify-between"><span>{T("অতিরিক্ত","Extra")} {est.extraKm} km × {bdt(est.perKm)}</span><b>{bdt(est.extraKm*est.perKm)}</b></p>
     <p className="flex justify-between border-t border-teal-200 pt-2 text-lg"><span className="font-bold">{T("মোট আনুমানিক ভাড়া","Total estimated fare")}</span><b className="text-teal-700">{bdt(est.total)}</b></p>
     <p className="text-xs text-gray-500">{T("আসল দূরত্ব অনুযায়ী ভাড়া সামান্য বদলাতে পারে। টোল/পার্কিং ভাড়ার বাইরে — থাকলে driver যাত্রা শুরুর আগেই পরিমাণ জানাবে, আপনি রাজি হলেই যাত্রা শুরু হবে।","Final fare may vary slightly with actual distance. Toll/parking are extra — the driver must state the amount before starting, and the trip starts only if you agree.")}</p>
    </div>
    <div className="mt-5 flex gap-2">
     <button onClick={()=>setStep("form")} className="flex-1 rounded-xl border py-3 font-bold">{T("← ঠিক করুন","← Edit")}</button>
     <button disabled={busy} onClick={submit} className="flex-[2] rounded-xl bg-teal-600 py-3 font-bold text-white disabled:opacity-50">{busy?T("পাঠানো হচ্ছে…","Sending…"):T("✅ নিশ্চিত করে অ্যাম্বুলেন্স খুঁজুন","✅ Confirm & find ambulance")}</button>
    </div>
   </section>
  ):(
   <div className="mt-6 grid gap-6 lg:grid-cols-5">
    <section className="lg:col-span-3 space-y-4 rounded-3xl border bg-white p-5 md:p-7 shadow-sm">
     <div className="grid md:grid-cols-2 gap-4">
      <div><label className={lbl}>{T("রোগীর নাম *","Patient name *")}</label><input className={inp} placeholder={T("যেমন: মোঃ রহিম উদ্দিন","e.g. Md. Rahim Uddin")} value={f.patientName||""} onChange={e=>setF({...f,patientName:e.target.value})}/><Err k="patientName"/></div>
      <div><label className={lbl}>{T("মোবাইল নম্বর *","Mobile number *")}</label><input className={inp} inputMode="tel" placeholder="01XXXXXXXXX" value={f.phone||""} onChange={e=>setF({...f,phone:e.target.value})}/><Err k="phone"/></div>
      <div><label className={lbl}>{T("Pickup জেলা *","Pickup district *")}</label>
       <select className={inp} value={f.pickupDistrict} onChange={e=>{setF({...f,pickupDistrict:e.target.value});if(f.destinationDistrict)autoDistance(f.destinationDistrict,e.target.value);}}><option value="">{T("জেলা বাছাই করুন","Select district")}</option>{BD_DISTRICTS.map(d=><option key={d}>{d}</option>)}</select><Err k="pickupDistrict"/></div>
      <div><label className={lbl}>{T("গন্তব্য জেলা","Destination district")}</label>
       <select className={inp} value={f.destinationDistrict} onChange={e=>{setF({...f,destinationDistrict:e.target.value});if(e.target.value)autoDistance(e.target.value);}}><option value="">{T("একই জেলা","Same district")}</option>{BD_DISTRICTS.map(d=><option key={d}>{d}</option>)}</select></div>
     </div>
     <div><label className={lbl}>{T("Pickup ঠিকানা *","Pickup address *")}</label><input className={inp} placeholder={T("বাসা/হোল্ডিং, রোড, এলাকা, ল্যান্ডমার্ক","House, road, area, landmark")} value={f.pickupAddress||""} onChange={e=>setF({...f,pickupAddress:e.target.value})}/><Err k="pickupAddress"/></div>
     <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={useGps} disabled={gpsBusy} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{gpsBusy?T("Location খুঁজছি…","Finding location…"):T("📍 আমার location ব্যবহার করুন","📍 Use my location")}</button>
      {f.pickupLat&&<a target="_blank" rel="noreferrer" href={mapsLink(f.pickupLat,f.pickupLng)} className="text-sm font-bold text-teal-700 underline">{T("Map-এ pickup দেখুন","View pickup on map")}</a>}
      {f.pickupDistrict&&f.pickupAddress&&BD_DISTRICTS.some(d=>d!==f.pickupDistrict&&f.pickupAddress.toLowerCase().includes(d.toLowerCase()))&&<span className="text-sm font-semibold text-amber-700">⚠️ {T("ঠিকানায় অন্য জেলার নাম আছে — pickup জেলা ঠিক আছে কিনা দেখুন","Address mentions another district — please check pickup district")}</span>}
     </div>
     <div><label className={lbl}>{T("কোন হাসপাতালে / গন্তব্য *","Destination hospital *")}</label><input className={inp} placeholder={T("হাসপাতালের নাম","Hospital name")} value={f.destination||""} onChange={e=>setF({...f,destination:e.target.value})}/><Err k="destination"/></div>
     <div className="grid md:grid-cols-2 gap-4">
      <div><label className={lbl}>{T("অ্যাম্বুলেন্সের ধরন *","Ambulance type *")}</label>
       <select className={inp} value={f.type} onChange={e=>setF({...f,type:e.target.value})}>{AMB_TYPES.map(t=><option key={t.id} value={t.id}>{tr6(locale,t.bn,t.en)} — {tr6(locale,t.forBn,t.forEn)}</option>)}</select><Err k="type"/>
       <p className="text-xs text-gray-500 mt-1">{typeInfo?.equip}</p></div>
      <div><label className={lbl}>{T("আনুমানিক দূরত্ব (km) *","Approx. distance (km) *")}</label>
       <input className={inp} type="number" min="0.5" max="600" step="0.5" placeholder="10" value={f.distanceKm} onChange={e=>setF({...f,distanceKm:e.target.value,distanceAuto:false})}/><Err k="distanceKm"/>{f.distanceAuto&&<p className="text-xs text-gray-500 mt-1">{T("জেলা অনুযায়ী auto হিসাব — আসল দূরত্ব জানলে বদলে দিন","Auto-estimated from districts — edit if you know the real distance")}</p>}</div>
     </div>
     <div><label className={lbl}>{T("রোগীর অবস্থা","Patient condition")}</label>
      <textarea className={inp} placeholder={T("অক্সিজেন/স্ট্রেচার/সঙ্গী লাগবে কিনা লিখুন","Oxygen / stretcher / attendant needed?")} value={f.conditionNote||""} onChange={e=>setF({...f,conditionNote:e.target.value})}/></div>
     <div><label className={lbl}>{T("সময় (এখনই হলে খালি রাখুন)","Time (leave empty for now)")}</label>
      <input className={inp} type="datetime-local" min={dhakaDateTimeLocalMin()} value={f.scheduledAt||""} onChange={e=>setF({...f,scheduledAt:e.target.value})}/><Err k="scheduledAt"/><p className="text-xs text-gray-500 mt-1">{T("আগাম বুকিং হলে pickup-এর ১ ঘণ্টা আগে থেকে ambulance assign হবে।","For advance bookings, an ambulance is assigned from 1 hour before pickup.")}</p></div>
     <div className="rounded-2xl bg-teal-50 p-4 space-y-1">
      <p className="flex justify-between"><span>{T("বেস ভাড়া","Base fare")} ({est.includedKm} km {T("সহ","included")})</span><b>{bdt(est.baseFare)}</b></p>
      <p className="flex justify-between"><span>{T("অতিরিক্ত","Extra")} {est.extraKm} km × {bdt(est.perKm)}/km</span><b>{bdt(est.extraKm*est.perKm)}</b></p>
      <p className="flex justify-between border-t border-teal-200 pt-2 text-lg"><span className="font-bold">{T("আনুমানিক ভাড়া","Estimated fare")}</span><b className="text-teal-700">{bdt(est.total)}</b></p>
     </div>
     <button type="button" onClick={()=>{setF({type:"BASIC",pickupDistrict:"",destinationDistrict:"",distanceKm:""});setErrors({});setMsg("");}} className="w-full rounded-xl border py-2.5 text-sm font-bold">{T("ফর্ম মুছে নতুন করে শুরু করুন","Clear form & start again")}</button>
     <button onClick={toConfirm} className="w-full rounded-xl bg-teal-600 py-3.5 text-lg font-bold text-white shadow-lg shadow-teal-600/25">{T("ভাড়া দেখে এগিয়ে যান →","Review & continue →")}</button>
     <p className="text-xs text-gray-500 text-center">{T("বুকিং করলেই টাকা কাটবে না — অ্যাম্বুলেন্স নিশ্চিত হলে driver-কে ভাড়া দেবেন।","No charge on booking — pay the driver after confirmation.")}</p>
    </section>
    <aside className="lg:col-span-2 space-y-6">
     <section className="rounded-3xl border bg-white p-5 shadow-sm">
      <h2 className="font-black">{f.pickupDistrict?`${f.pickupDistrict} — ${T("online verified ambulance","online verified ambulances")}`:T("জেলা বাছাই করলে available ambulance দেখা যাবে","Select a district to see available ambulances")}</h2>
      {loadingVeh&&<div className="mt-3 space-y-2"><div className="h-16 animate-pulse rounded-2xl bg-gray-100"/><div className="h-16 animate-pulse rounded-2xl bg-gray-100"/></div>}
      {f.pickupDistrict&&!loadingVeh&&vehicles.length===0&&<p className="mt-3 text-gray-600">{T("এই জেলায় এই মুহূর্তে online verified ambulance নেই। বুকিং পাঠালে control room ফোন করে ব্যবস্থা করবে। জরুরি হলে","No online verified ambulance in this district right now. Send a booking and the control room will call to arrange one. In an emergency call")} <a className="font-bold text-red-600" href="tel:999">999</a>।</p>}
      {vehicles.map((v:any)=><div key={v.id} className="mt-3 rounded-2xl bg-teal-50 border border-teal-100 p-3">
       <b>🚑 {v.regNo}</b> · {v.type} · <span className="text-teal-700 font-semibold">{v.source==="HOSPITAL"?T("Hospital fleet","Hospital fleet"):v.source==="TSHASTHO_OWN"?"Tshastho":T("Verified provider","Verified provider")}</span>
       <br/><span className="text-sm text-gray-600">{v.equipment||""}{v.driverName?` · Driver: ${v.driverName}`:""}</span></div>)}
     </section>
     <section className="rounded-3xl border bg-white p-5 shadow-sm">
      <h2 className="font-black">{T("ভাড়ার তালিকা","Fare chart")}</h2>
      <div className="mt-3 space-y-2">{AMB_TYPES.map(t=>{const r=rules.find((x:any)=>x.type===t.id&&!x.district);const e=fareEstimate(r,10,t.id);
       return <button key={t.id} onClick={()=>setF({...f,type:t.id})} className={`w-full text-left rounded-xl p-3 ${f.type===t.id?"bg-teal-600 text-white":"bg-gray-50"}`}>
        <span className="flex justify-between font-bold"><span>{tr6(locale,t.bn,t.en)}</span><span>{bdt(e.baseFare)} + {bdt(e.perKm)}/km</span></span>
        <span className={`text-xs ${f.type===t.id?"text-teal-50":"text-gray-500"}`}>{tr6(locale,t.forBn,t.forEn)} · {t.equip} · 10km ≈ {bdt(e.total)}</span></button>;})}</div>
      <p className="mt-3 text-xs text-gray-500">{T("জেলা অনুযায়ী ভাড়া admin থেকে আলাদা সেট করা থাকলে সেটাই প্রযোজ্য হবে।","District-specific fares set by admin will apply where available.")}</p>
     </section>
    </aside>
   </div>
  )}
  <section className="mt-8 rounded-3xl border bg-white p-5 md:p-7 shadow-sm">
   <h2 className="text-xl font-black">{T("আমার বুকিং / আগের বুকিং","My bookings / Previous bookings")}</h2>
   <div className="mt-3 flex flex-wrap gap-2">
    <input className="min-w-[220px] flex-1 rounded-xl border px-3 py-2.5" inputMode="tel" placeholder={T("মোবাইল নম্বর দিয়ে খুঁজুন","Search by mobile number")} value={histPhone} onChange={e=>setHistPhone(e.target.value)}/>
    <button onClick={searchHistory} className="rounded-xl bg-slate-900 px-5 py-2.5 font-bold text-white">{T("খুঁজুন","Search")}</button>
   </div>
   {history.length===0?<p className="mt-3 text-gray-500">{T("এই device-এ সংরক্ষিত বুকিং এখানে দেখা যাবে।","Bookings saved on this device will appear here.")}</p>:
   <div className="mt-4 grid gap-3 md:grid-cols-2">{history.map((h:any)=>
    <button key={h.id} onClick={()=>{setBooking(h);setStep("track");poll(h.id);window.scrollTo({top:0,behavior:"smooth"});}} className="rounded-2xl border p-4 text-left hover:border-teal-400">
     <span className="flex justify-between gap-2"><b>{h.code||bookingCode(h.id)}</b><span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800">{(STATUS_LABEL[h.status]?tr6(locale,STATUS_LABEL[h.status].bn,STATUS_LABEL[h.status].en):h.status)}</span></span>
     <span className="mt-1 block text-sm text-gray-600">{h.pickupDistrict} → {h.destination} · {bdt(h.estimatedFare)} · {fmtDate6(h.createdAt,locale)}</span>
    </button>)}</div>}
  </section>
 </main>;
}
