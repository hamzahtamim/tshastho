"use client";
import{useEffect,useState}from"react";
import Link from"next/link";
import{BD_DISTRICTS,AMB_TYPES,bdt,STATUS_LABEL}from"@/lib/ambulance";
import{useLanguage}from"@/i18n/LanguageProvider";
import { tr6, fmtDate6, fmtDateTime6, todayDhaka, tomorrowDhaka, dhakaDateTimeLocalMin } from "@/lib/i18n6";
export default function Page(){
 const{locale}=useLanguage() as any;const bn=locale==="bn";const T=(b:string,e:string)=>tr6(locale,b,e);
 const[mounted,setMounted]=useState(false);useEffect(()=>{setMounted(true);},[]);
 const shareGps=(veh:any)=>{if(!navigator.geolocation){setMsg(T("GPS নেই এই device-এ","No GPS on this device"));return;}
  const send=()=>navigator.geolocation.getCurrentPosition(async pos=>{
   await fetch("/api/ambulance/vehicles",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:veh.id,lat:pos.coords.latitude,lng:pos.coords.longitude,locationOnly:true})});
   setMsg(T("📍 Live location পাঠানো হয়েছে — patient tracking-এ দেখতে পাবে","📍 Live location sent — patient can see it in tracking"));},()=>setMsg(T("Location permission পাওয়া যায়নি","Location permission denied")),{enableHighAccuracy:true,timeout:12000});
  send();};
 const[f,setF]=useState<any>({district:"Dhaka",source:"MARKETPLACE"});
 const[v,setV]=useState<any>({type:"BASIC",district:"Dhaka"});
 const[msg,setMsg]=useState("");const[providerId,setProviderId]=useState("");
 const[vehicles,setVehicles]=useState<any[]>([]);const[queue,setQueue]=useState<any[]>([]);
 const inp="w-full rounded-xl border px-3 py-2.5 bg-white";const lbl="block text-sm font-semibold mb-1";
 useEffect(()=>{const id=localStorage.getItem("amb-provider-id")||"";setProviderId(id);if(id)setV((x:any)=>({...x,providerId:id}));},[]);
 const loadMine=async(id=providerId)=>{if(!id)return;
  const r=await fetch(`/api/ambulance/vehicles?providerId=${id}`);const d=await r.json();setVehicles(d.vehicles||[]);
  const q=await fetch(`/api/ambulance/requests?district=${encodeURIComponent(f.district)}`);const qd=await q.json();
  // Dispatch queue: admin API chara public list nai, tai nijer district-er searching request control room theke ashe — ekhane available vehicle status dekha jay
  setQueue([]);};
 useEffect(()=>{loadMine();},[providerId]);
 const post=async(url:string,b:any)=>{const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});const d=await r.json();
  setMsg(r.ok?("✅ "+(d.message||"সফল")):("⚠️ "+(d.error||"Error")));return{r,d};};
 const register=async()=>{const{r,d}=await post("/api/ambulance/providers",f);
  if(r.ok&&d.provider){setProviderId(d.provider.id);localStorage.setItem("amb-provider-id",d.provider.id);setV({...v,providerId:d.provider.id,district:f.district});setF({district:f.district,source:"MARKETPLACE"});}}; // form reset
 const addVehicle=async()=>{const{r}=await post("/api/ambulance/vehicles",{...v,providerId});if(r.ok){setV({type:v.type,district:v.district,providerId});loadMine();}}; // form reset — ek-i regNo abar submit hobe na
 const toggle=async(veh:any)=>{const r=await fetch("/api/ambulance/vehicles",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:veh.id,isOnline:!veh.isOnline})});
  const d=await r.json();setMsg(r.ok?(d.vehicle.isOnline?"🟢 Online — এখন booking পাবেন":"⚪ Offline করা হয়েছে"):("⚠️ "+(d.error||"Error")));loadMine();};
 if(!mounted)return <main className="mx-auto max-w-6xl px-4 py-8" aria-busy="true"><div className="h-10 w-72 animate-pulse rounded-xl bg-gray-200"/><div className="mt-6 grid gap-6 lg:grid-cols-2"><div className="h-96 animate-pulse rounded-3xl bg-gray-100"/><div className="h-96 animate-pulse rounded-3xl bg-gray-100"/></div></main>;
 return <main className="mx-auto max-w-6xl px-4 py-8">
  <div className="flex flex-wrap justify-between gap-3 items-end">
   <div><h1 className="text-3xl font-black">{T("Ambulance Provider / Hospital Fleet","Ambulance Provider / Hospital Fleet")}</h1>
   <p className="text-gray-600 mt-1">{T("Marketplace provider ও hospital fleet একই system-এ — ভবিষ্যতে Tshastho own fleet-ও। Licence verify হলে online booking পাবেন, ভাড়া থেকে commission কেটে বাকিটা আপনার।","Marketplace providers and hospital fleets in one system — Tshastho own fleet in future. Once your licence is verified you get online bookings; fare minus commission is yours.")}</p></div>
   <Link href="/ambulance" className="rounded-full border px-4 py-2 text-sm font-bold">{T("← Patient booking","← Patient booking")}</Link>
  </div>
  {msg&&<p className="mt-4 rounded-xl bg-amber-50 border border-amber-200 p-3 font-semibold">{msg}</p>}
  {providerId&&<button onClick={()=>{localStorage.removeItem("amb-provider-id");setProviderId("");setVehicles([]);setMsg(T("এই device থেকে Provider ID সরানো হয়েছে।","Provider ID removed from this device."));}} className="mt-3 rounded-full border px-4 py-1.5 text-sm font-bold">{T("এই device থেকে বের হোন","Forget me on this device")}</button>}
  {providerId&&<p className="mt-3 text-sm">{T("আপনার Provider ID:","Your Provider ID:")} <b className="select-all">{providerId}</b> <span className="text-gray-500">{T("(সংরক্ষণ করুন — ambulance add ও online করতে লাগবে)","(save it — needed to add ambulances and go online)")}</span></p>}
  <div className="mt-6 grid gap-6 lg:grid-cols-2">
   <section className="space-y-4 rounded-3xl border bg-white p-5 shadow-sm"><h2 className="text-xl font-black">{T("১. Provider registration","1. Provider registration")}</h2>
    <div><label className={lbl}>{T("Company / Hospital নাম *","Company / Hospital name *")}</label><input className={inp} value={f.name||""} onChange={e=>setF({...f,name:e.target.value})}/></div>
    <div className="grid grid-cols-2 gap-3">
     <div><label className={lbl}>{T("মোবাইল *","Mobile *")}</label><input className={inp} placeholder="01XXXXXXXXX" value={f.phone||""} onChange={e=>setF({...f,phone:e.target.value})}/></div>
     <div><label className={lbl}>{T("ধরন","Type")}</label><select className={inp} value={f.source} onChange={e=>setF({...f,source:e.target.value})}><option value="MARKETPLACE">Marketplace Provider</option><option value="HOSPITAL">Hospital Fleet</option><option value="TSHASTHO_OWN">Tshastho Own Fleet (future)</option></select></div>
    </div>
    <div className="grid grid-cols-2 gap-3">
     <div><label className={lbl}>{T("জেলা *","District *")}</label><select className={inp} value={f.district} onChange={e=>setF({...f,district:e.target.value})}>{BD_DISTRICTS.map(d=><option key={d}>{d}</option>)}</select></div>
     <div><label className={lbl}>{T("Trade licence নম্বর *","Trade licence number *")}</label><input className={inp} value={f.tradeLicence||""} onChange={e=>setF({...f,tradeLicence:e.target.value})}/></div>
    </div>
    <div><label className={lbl}>{T("ঠিকানা","Address")}</label><input className={inp} value={f.address||""} onChange={e=>setF({...f,address:e.target.value})}/></div>
    <button className="w-full rounded-xl bg-teal-600 py-3 font-bold text-white" onClick={register}>{T("Verification-এর জন্য পাঠান","Submit for verification")}</button>
    <p className="text-xs text-gray-500">{T("Admin licence যাচাই করে approve করলে আপনার ambulance patient-দের কাছে online দেখা যাবে। ভুয়া তথ্য দিলে account বন্ধ হবে।","After admin verifies your licence, your ambulances appear online to patients. False information will close the account.")}</p>
   </section>
   <section className="space-y-4 rounded-3xl border bg-white p-5 shadow-sm"><h2 className="text-xl font-black">{T("২. Ambulance add করুন","2. Add ambulance")}</h2>
    <div><label className={lbl}>Provider ID *</label><input className={inp} value={providerId} onChange={e=>{setProviderId(e.target.value);localStorage.setItem("amb-provider-id",e.target.value);}}/></div>
    <div className="grid grid-cols-2 gap-3">
     <div><label className={lbl}>{T("Registration নম্বর *","Registration number *")}</label><input className={inp} placeholder="DHAKA-METRO-CHA-00-0000" value={v.regNo||""} onChange={e=>setV({...v,regNo:e.target.value})}/></div>
     <div><label className={lbl}>{T("ধরন *","Type *")}</label><select className={inp} value={v.type} onChange={e=>setV({...v,type:e.target.value})}>{AMB_TYPES.map(t=><option key={t.id} value={t.id}>{t.bn}</option>)}</select></div>
     <div><label className={lbl}>{T("জেলা *","District *")}</label><select className={inp} value={v.district} onChange={e=>setV({...v,district:e.target.value})}>{BD_DISTRICTS.map(d=><option key={d}>{d}</option>)}</select></div>
     <div><label className={lbl}>Equipment</label><input className={inp} placeholder="Oxygen, monitor, stretcher…" value={v.equipment||""} onChange={e=>setV({...v,equipment:e.target.value})}/></div>
     <div><label className={lbl}>{T("Driver নাম *","Driver name *")}</label><input className={inp} value={v.driverName||""} onChange={e=>setV({...v,driverName:e.target.value})}/></div>
     <div><label className={lbl}>{T("Driver মোবাইল *","Driver mobile *")}</label><input className={inp} placeholder="01XXXXXXXXX" value={v.driverPhone||""} onChange={e=>setV({...v,driverPhone:e.target.value})}/></div>
     <div><label className={lbl}>Fitness expiry *</label><input className={inp} type="date" min={tomorrowDhaka()} value={v.fitnessExpiry||""} onChange={e=>setV({...v,fitnessExpiry:e.target.value})}/></div>
     <div><label className={lbl}>Insurance expiry *</label><input className={inp} type="date" min={tomorrowDhaka()} value={v.insuranceExpiry||""} onChange={e=>setV({...v,insuranceExpiry:e.target.value})}/></div>
    </div>
    <button className="w-full rounded-xl bg-teal-600 py-3 font-bold text-white" onClick={addVehicle}>{T("Add ambulance","Add ambulance")}</button>
   </section>
  </div>
  <section className="mt-6 rounded-3xl border bg-white p-5 shadow-sm">
   <div className="flex justify-between items-center"><h2 className="text-xl font-black">{T("৩. আমার ambulance ও online status","3. My ambulances & online status")}</h2>
   <button onClick={()=>loadMine()} className="rounded-full border px-4 py-1.5 text-sm font-bold">Refresh</button></div>
   {!providerId?<p className="mt-3 text-gray-600">{T("আগে registration করুন বা Provider ID বসান।","Register first or enter your Provider ID.")}</p>:
    vehicles.length===0?<p className="mt-3 text-gray-600">{T("এখনো কোনো ambulance add হয়নি। উপরে add করুন, তারপর online করুন — online থাকলেই patient booking auto-assign হবে।","No ambulance added yet. Add one above, then go online — online ambulances get auto-assigned bookings.")}</p>:
    <div className="mt-4 grid md:grid-cols-2 gap-3">{vehicles.map((veh:any)=>
     <div key={veh.id} className="rounded-2xl border p-4 flex justify-between gap-3">
      <div><b>🚑 {veh.regNo}</b> · {veh.type} · {veh.district}<br/>
      <span className="text-sm text-gray-600">{veh.driverName||"Driver নেই"} {veh.driverPhone?`· ${veh.driverPhone}`:""}<br/>{veh.equipment||""}</span><br/>
      <span className={`text-sm font-bold ${veh.isOnline?"text-teal-700":"text-gray-400"}`}>{veh.isOnline?"🟢 Online — booking পাচ্ছেন":"⚪ Offline"}</span>
      <span className="text-sm text-gray-500"> · {veh.status}</span>
      {(()=>{const exp=(d:any)=>!d||new Date(d).getTime()+86400000<=Date.now();const soon=(d:any)=>d&&!exp(d)&&new Date(d).getTime()<Date.now()+30*86400000;
       return <span className={`block text-sm font-bold ${exp(veh.fitnessExpiry)||exp(veh.insuranceExpiry)?"text-red-700":soon(veh.fitnessExpiry)||soon(veh.insuranceExpiry)?"text-amber-700":"text-gray-500"}`}>
        {exp(veh.fitnessExpiry)||exp(veh.insuranceExpiry)?T("⚠️ Fitness/insurance expired — renew না করলে online/booking হবে না","⚠️ Fitness/insurance expired — renew to go online/get bookings")
        :soon(veh.fitnessExpiry)||soon(veh.insuranceExpiry)?T("⚠️ Fitness/insurance ৩০ দিনের মধ্যে expiry হবে","⚠️ Fitness/insurance expires within 30 days")
        :`Fitness ${veh.fitnessExpiry?fmtDate6(veh.fitnessExpiry,locale):"—"} · Insurance ${veh.insuranceExpiry?fmtDate6(veh.insuranceExpiry,locale):"—"}`}</span>;})()}
      <span className="mt-2 flex flex-wrap gap-1">
       <input type="date" id={`fit-${veh.id}`} className="rounded-lg border px-2 py-1 text-xs" min={tomorrowDhaka()} title="New fitness expiry"/>
       <input type="date" id={`ins-${veh.id}`} className="rounded-lg border px-2 py-1 text-xs" min={tomorrowDhaka()} title="New insurance expiry"/>
       <button onClick={async()=>{const r=await fetch("/api/ambulance/vehicles",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:veh.id,providerId,renewDocs:true,fitnessExpiry:(document.getElementById(`fit-${veh.id}`) as HTMLInputElement).value||undefined,insuranceExpiry:(document.getElementById(`ins-${veh.id}`) as HTMLInputElement).value||undefined})});
        const d=await r.json();setMsg(r.ok?"✅ "+(d.message||"Updated"):("⚠️ "+(d.error||"Error")));loadMine();}}
        className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-bold text-white">{T("Expiry renew","Renew expiry")}</button>
      </span></div>
      <div className="flex flex-col gap-2"><button onClick={()=>shareGps(veh)} className="h-fit rounded-full border border-teal-600 px-4 py-2 font-bold text-teal-700">📍 {T("Live location","Live location")}</button>
      <button onClick={()=>toggle(veh)} className={`h-fit rounded-full px-4 py-2 font-bold text-white ${veh.isOnline?"bg-gray-500":"bg-teal-600"}`}>{veh.isOnline?T("Offline করুন","Go offline"):T("Online করুন","Go online")}</button></div>
     </div>)}</div>}
   <p className="mt-4 text-sm text-gray-500">{T("Booking auto-assign হলে patient সরাসরি driver-এর নম্বরে কল করতে পারবে। Trip শেষে status COMPLETED করলে ভাড়া − commission = আপনার net হিসাব admin panel-এ জমা হবে।","When auto-assigned, the patient can call the driver directly. On COMPLETED, fare − commission = your net in the admin panel.")}</p>
  </section>
 </main>;
}
