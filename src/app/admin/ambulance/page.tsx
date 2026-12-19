"use client";
import{useEffect,useState}from"react";
import{AMB_TYPES,BD_DISTRICTS,STATUS_LABEL,bdt}from"@/lib/ambulance";
export default function Page(){
 const[d,setD]=useState<any>(null);const[msg,setMsg]=useState("");
 const[fare,setFare]=useState<any>({type:"BASIC",district:"",baseFare:800,includedKm:5,perKm:60,commissionRate:10});
 const[assign,setAssign]=useState<any>({});
 const load=()=>fetch("/api/ambulance/admin").then(async r=>{const j=await r.json();setD(r.ok?j:{error:j.error||"Load failed"});}).catch(()=>setD({error:"Load failed"}));
 useEffect(()=>{load();const t=setInterval(load,15000);return()=>clearInterval(t);},[]);
 const post=async(b:any)=>{const r=await fetch("/api/ambulance/admin",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});
  const j=await r.json();setMsg(r.ok?"✅ সফল":("⚠️ "+(j.error||"Error")));load();};
 const inp="rounded-xl border px-3 py-2 bg-white";const card="rounded-3xl border bg-white p-5 shadow-sm";
 if(!d)return <main className="mx-auto max-w-6xl px-4 py-8"><h1 className="text-3xl font-black">Ambulance Control Room</h1><p className="mt-4">Loading…</p></main>;
 if(d.error)return <main className="mx-auto max-w-6xl px-4 py-8"><h1 className="text-3xl font-black">Ambulance Control Room</h1>
  <p className="mt-4 rounded-2xl bg-red-50 border border-red-200 p-4 font-semibold">{d.error}</p>
  <a href="/login" className="mt-3 inline-block rounded-full bg-teal-600 px-5 py-2.5 font-bold text-white">Admin login</a></main>;
 const s=d.summary||{};
 return <main className="mx-auto max-w-6xl px-4 py-8 space-y-6">
  <div className="flex flex-wrap justify-between gap-3 items-end">
   <div><h1 className="text-3xl font-black">🚑 Ambulance Control Room</h1>
   <p className="text-gray-600">Provider verify, dispatch, fare ও হিসাব — সব এক জায়গায়। ১৫ সেকেন্ডে auto-refresh।</p></div>
   <button onClick={()=>post({action:"seed"})} className="rounded-full border border-teal-600 px-4 py-2 font-bold text-teal-700">Fare + Control Room seed করুন</button>
  </div>
  {msg&&<p className="rounded-xl bg-amber-50 border border-amber-200 p-3 font-semibold">{msg}</p>}
  <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
   {[["Online ambulance",s.online],["Searching booking",s.searching],["Pending provider",s.pendingProviders],["Completed trip",s.completed],
     ["Gross ভাড়া",bdt(s.gross||0)],["Commission",bdt(s.commission||0)],["Provider net",bdt(s.net||0)],["মোট booking",(d.requests||[]).length]
    ].map(([k,val]:any)=><div key={k} className={card}><p className="text-sm text-gray-500">{k}</p><p className="text-2xl font-black mt-1">{val}</p></div>)}
  </section>

  <section className={card}><h2 className="text-xl font-black">Booking / Dispatch queue</h2>
   {(d.requests||[]).length===0?<p className="mt-3 text-gray-600">কোনো booking নেই।</p>:
   <div className="mt-4 space-y-3">{d.requests.map((r:any)=>
    <div key={r.id} className="rounded-2xl border p-4">
     <div className="flex flex-wrap justify-between gap-2">
      <b>{r.code} · {r.patientName} · {r.phone}</b>
      <span className={`rounded-full px-3 py-1 text-xs font-bold ${r.status==="SEARCHING"?"bg-amber-100 text-amber-900":r.status==="COMPLETED"?"bg-teal-100 text-teal-900":r.status==="CANCELLED"?"bg-red-100 text-red-900":"bg-blue-100 text-blue-900"}`}>{STATUS_LABEL[r.status]?.bn||r.status}</span>
     </div>
     <p className="text-sm text-gray-600 mt-1">{r.pickupAddress}, {r.pickupDistrict} → {r.destination} · {r.type} · {Math.max(0, Number(r.distanceKm) || 0)} km · ভাড়া {bdt(r.estimatedFare)} · {new Date(r.createdAt).toLocaleString("bn-BD")}</p>
     {r.conditionNote&&<p className="text-sm mt-1">অবস্থা: {r.conditionNote}</p>}
     {!["COMPLETED","CANCELLED"].includes(r.status)&&<div className="mt-3 flex flex-wrap gap-2 items-center">
      <select className={inp} value={assign[r.id]||""} onChange={e=>setAssign({...assign,[r.id]:e.target.value})}>
       <option value="">Ambulance বাছাই করুন</option>
       {(d.vehicles||[]).filter((v:any)=>v.isActive).map((v:any)=><option key={v.id} value={v.id} disabled={!v.isOnline}>{v.regNo} · {v.type} · {v.district} · {v.isOnline?"online":"offline"} · {v.status}</option>)}
      </select>
      <button disabled={!assign[r.id]} onClick={()=>post({action:"assign",requestId:r.id,vehicleId:assign[r.id]})} className="rounded-full bg-teal-600 px-4 py-2 font-bold text-white disabled:opacity-40">Assign করুন</button>
      {/^[+0-9][0-9\s-]{5,}$/.test(String(r.phone||"")) ? <a href={`tel:${String(r.phone).replace(/[^+0-9]/g,"")}`} className="rounded-full border px-4 py-2 font-bold">Patient-কে কল</a> : <span className="rounded-full border px-4 py-2 font-bold text-red-600">Phone number thik nai: {r.phone}</span>}
      <button onClick={()=>{if(confirm("Booking বাতিল করবেন?"))post({action:"cancelRequest",requestId:r.id,reason:"Control room cancelled"});}} className="rounded-full border border-red-300 px-4 py-2 font-bold text-red-700">বাতিল</button>
     </div>}
    </div>)}</div>}
  </section>

  <section className={card}><h2 className="text-xl font-black">Provider verification</h2>
   <div className="mt-4 space-y-3">{(d.providers||[]).map((p:any)=>
    <div key={p.id} className="rounded-2xl border p-4 flex flex-wrap justify-between gap-3">
     <div><b>{p.name}</b> · {p.source} · {p.district}<br/>
     <span className="text-sm text-gray-600">{p.phone} · Licence: {p.tradeLicence||"—"} · Status: <b>{p.status}</b></span></div>
     <div className="flex gap-2 h-fit">
      {p.status!=="APPROVED"&&<button onClick={()=>post({action:"providerStatus",id:p.id,status:"APPROVED"})} className="rounded-full bg-teal-600 px-4 py-2 font-bold text-white">Approve</button>}
      {p.status!=="REJECTED"&&<button onClick={()=>post({action:"providerStatus",id:p.id,status:"REJECTED"})} className="rounded-full border border-red-300 px-4 py-2 font-bold text-red-700">Reject</button>}
      {p.status==="APPROVED"&&<button onClick={()=>post({action:"providerStatus",id:p.id,status:"SUSPENDED"})} className="rounded-full border px-4 py-2 font-bold">Suspend</button>}
     </div>
    </div>)}</div>
  </section>

  <div className="grid lg:grid-cols-2 gap-6">
   <section className={card}><h2 className="text-xl font-black">Fare rule সেট করুন</h2>
    <div className="mt-4 grid grid-cols-2 gap-3">
     <select className={inp} value={fare.type} onChange={e=>setFare({...fare,type:e.target.value})}>{AMB_TYPES.map(t=><option key={t.id} value={t.id}>{t.bn}</option>)}</select>
     <select className={inp} value={fare.district} onChange={e=>setFare({...fare,district:e.target.value})}><option value="">সারা বাংলাদেশ</option>{BD_DISTRICTS.map(x=><option key={x}>{x}</option>)}</select>
     {[["baseFare","Base fare ৳"],["includedKm","Included km"],["perKm","Per km ৳"],["commissionRate","Commission %"]].map(([k,label]:any)=>
      <label key={k} className="text-sm font-semibold">{label}<input className={inp+" w-full mt-1"} type="number" value={fare[k]} onChange={e=>setFare({...fare,[k]:e.target.value})}/></label>)}
    </div>
    <button onClick={()=>post({action:"fareRule",...fare,district:fare.district||null})} className="mt-4 w-full rounded-xl bg-teal-600 py-3 font-bold text-white">Fare save করুন</button>
    <div className="mt-4 space-y-1 text-sm">{(d.rules||[]).map((r:any)=><p key={r.id} className="flex justify-between border-b py-1"><span>{r.type} · {r.district||"সারা বাংলাদেশ"}</span><b>{bdt(r.baseFare)} ({r.includedKm}km) + {bdt(r.perKm)}/km · {r.commissionRate}%</b></p>)}</div>
   </section>
   <section className={card}><h2 className="text-xl font-black">Fleet</h2>
    {(d.vehicles||[]).length===0?<p className="mt-3 text-gray-600">কোনো ambulance নেই — provider page থেকে add করুন।</p>:
    <div className="mt-4 space-y-3">{d.vehicles.map((v:any)=>
     <div key={v.id} className="rounded-2xl border p-3 flex justify-between gap-3">
      <div><b>🚑 {v.regNo}</b> · {v.type} · {v.district}<br/><span className="text-sm text-gray-600">{v.driverName||""} {v.driverPhone||""} · {v.status}</span></div>
      <button onClick={()=>post({action:"vehicleOnline",id:v.id,isOnline:!v.isOnline})} className={`h-fit rounded-full px-4 py-2 font-bold text-white ${v.isOnline?"bg-gray-500":"bg-teal-600"}`}>{v.isOnline?"Offline":"Online"}</button>
     </div>)}</div>}
   </section>
  </div>
 </main>;
}
