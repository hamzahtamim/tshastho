"use client";
import { useEffect, useState } from "react";
import { BD_DISTRICTS, HC_SERVICES } from "@/lib/home-care";
const inp="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600";
export default function AdminHomeCare(){
 const [data,setData]=useState<any>(null);const [msg,setMsg]=useState("");const [tab,setTab]=useState("bookings");
 const [price,setPrice]=useState<any>({service:"CAREGIVER",basePrice:900,travelFee:150,commissionRate:12,district:""});
 async function load(){const r=await fetch("/api/home-care/admin",{credentials:"include"});const j=await r.json();
  if(r.ok)setData(j);else setMsg(j.error||"Admin login lagbe");}
 useEffect(()=>{load();const t=setInterval(load,30000);return ()=>clearInterval(t);},[]);
 async function act(action:string,extra:any={}){
  const r=await fetch("/api/home-care/admin",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,...extra})});
  const j=await r.json();setMsg(j.error||j.message||"Done");load();
 }
 if(!data)return <main className="mx-auto max-w-6xl px-4 py-10">
  <h1 className="text-2xl font-black">🏠 Home Care Control Room</h1>
  {msg?<p className="mt-3 rounded-xl bg-amber-50 p-4 font-semibold text-amber-900">{msg}</p>
   :<div className="mt-4 h-40 animate-pulse rounded-3xl bg-slate-100"/>}</main>;
 const s=data.summary;
 const approved=data.providers.filter((p:any)=>p.status==="APPROVED");
 return <main className="mx-auto max-w-7xl px-4 py-6">
  <h1 className="text-3xl font-black">🏠 Home Care Control Room</h1>
  <p className="text-sm text-slate-600">Live booking queue, provider verification, price, incident, payout — hisab page-to-page milbe.</p>
  {msg&&<p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">{msg}</p>}
  <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
   {[["Online provider",s.online],["Searching",s.searching],["Assessment",s.assessment],["In care",s.inCare],
     ["Completed",s.completed],["Pending provider",s.pendingProviders],["Open incident",s.openIncidents],["Expired doc",s.expiredDocs],
     ["Gross ৳",s.gross],["Commission ৳",s.commission],["Provider payable ৳",s.providerPayable],["Payout due ৳",s.payoutDue],
     ["Refund ৳",s.refunds],["Net ৳",s.net]].map(([a,v]:any)=>
    <div key={a} className="rounded-2xl border bg-white p-3 shadow-sm"><p className="text-xs font-bold text-slate-500">{a}</p><p className="text-xl font-black text-teal-900">{v}</p></div>)}
  </section>
  <div className="mt-5 flex flex-wrap gap-2">
   {[["bookings","Bookings"],["providers",`Providers (${data.providers.length})`],["prices","Price rules"],["incidents",`Incidents (${s.openIncidents})`],["payouts","Payouts"]].map(([id,label])=>
    <button key={id} onClick={()=>setTab(id)} className={`rounded-full px-4 py-2 text-sm font-black ${tab===id?"bg-teal-700 text-white":"bg-white border"}`}>{label}</button>)}
   <button onClick={()=>act("seed")} className="rounded-full bg-slate-800 px-4 py-2 text-sm font-black text-white">Seed price rules</button>
  </div>

  {tab==="bookings"&&<section className="mt-4 space-y-2">
   {data.bookings.length?data.bookings.map((b:any)=><div key={b.id} className="rounded-2xl border bg-white p-4 text-sm shadow-sm">
    <p><b>{b.code}</b> • {b.service} • {b.shift} • <b>{b.status}</b> • ৳{b.total} (commission ৳{b.commission}, provider ৳{b.providerPayable}){b.refundAmount?` • refund ৳${b.refundAmount}`:""}</p>
    <p className="text-slate-600">{b.patientName} • <a className="font-bold text-teal-700" href={`tel:${b.phone}`}>{b.phone}</a> • {b.address}, {b.upazila||""} {b.district} • {new Date(b.date).toLocaleDateString("en-GB")} {b.timeSlot||""}{b.redFlags?` • ⚠️ ${b.redFlags}`:""}</p>
    {b.conditionNote&&<p className="text-slate-600">{b.conditionNote}</p>}
    <div className="mt-2 flex flex-wrap items-center gap-2">
     <select className={inp} defaultValue={b.providerId||""} id={"assign-"+b.id}>
      <option value="">Assign provider…</option>
      {approved.map((p:any)=><option key={p.id} value={p.id}>{p.name} ({p.role}, {p.district}){p.isOnline?" • online":""}</option>)}
     </select>
     <button onClick={()=>{const v=(document.getElementById("assign-"+b.id) as HTMLSelectElement).value;if(v)act("assign",{bookingId:b.id,providerId:v});}}
      className="rounded-xl bg-teal-700 px-3 py-2 font-bold text-white">Assign</button>
     <button onClick={()=>{const cp=prompt("Care plan likhun (ki hobe, ki hobe na, kokhon hospital)");if(cp)act("bookingStatus",{bookingId:b.id,status:b.status==="ASSESSMENT"?"ASSIGNED":b.status,carePlan:cp,note:"Supervisor care plan set"});}}
      className="rounded-xl bg-emerald-600 px-3 py-2 font-bold text-white">Care plan</button>
     {!["COMPLETED","CANCELLED"].includes(b.status)&&<button onClick={()=>{if(confirm("Cancel + refund?"))act("bookingStatus",{bookingId:b.id,status:"CANCELLED",refundAmount:b.total,note:"Control room cancelled, full refund"});}}
      className="rounded-xl bg-red-600 px-3 py-2 font-bold text-white">Cancel + refund</button>}
     {b.status==="SEARCHING"&&<button onClick={()=>act("bookingStatus",{bookingId:b.id,status:"NO_PROVIDER",note:"No verified provider — family callback/waitlist"})} className="rounded-xl border px-3 py-2 font-bold">No provider</button>}
    </div></div>)
    :<p className="rounded-2xl bg-white p-5 text-sm text-slate-600">Booking nei ekhono.</p>}
  </section>}

  {tab==="providers"&&<section className="mt-4 space-y-2">
   {data.providers.length?data.providers.map((p:any)=><div key={p.id} className="rounded-2xl border bg-white p-4 text-sm shadow-sm">
    <p><b>{p.name}</b> • {p.role} • {p.source} • <b>{p.status}</b>{p.isOnline?" • 🟢 online":""} • {p.district}{p.upazila?`, ${p.upazila}`:""} • ★ {p.rating||"—"} • completed {p.completedVisits}</p>
    <p className="text-slate-600"><a className="font-bold text-teal-700" href={`tel:${p.phone}`}>{p.phone}</a> • NID {p.nid||"—"} • Reg {p.registrationNo||"—"} • Licence {p.tradeLicence||"—"} • Exp {p.experienceYears||0}y {p.skills?`• ${p.skills}`:""}
     {p.documentExpired&&<b className="text-red-700"> • ⚠️ document expired</b>}{p.statusReason?` • ${p.statusReason}`:""}</p>
    <div className="mt-2 flex flex-wrap gap-2">
     {p.status!=="APPROVED"&&<button onClick={()=>act("providerStatus",{id:p.id,status:"APPROVED"})} className="rounded-xl bg-teal-700 px-3 py-2 font-bold text-white">Approve</button>}
     {p.status!=="REJECTED"&&<button onClick={()=>{const reason=prompt("Reject-er karon");if(reason)act("providerStatus",{id:p.id,status:"REJECTED",reason});}} className="rounded-xl bg-amber-500 px-3 py-2 font-bold text-white">Reject</button>}
     {p.status!=="SUSPENDED"&&<button onClick={()=>{const reason=prompt("Suspend-er karon");if(reason)act("providerStatus",{id:p.id,status:"SUSPENDED",reason});}} className="rounded-xl bg-red-500 px-3 py-2 font-bold text-white">Suspend</button>}
     <button onClick={()=>{const reason=prompt("Delete-er karon (active booking thakle hobe na)");if(reason&&confirm("Sotti delete?"))act("providerDelete",{id:p.id,reason});}} className="rounded-xl bg-slate-900 px-3 py-2 font-bold text-white">Delete</button>
    </div></div>)
    :<p className="rounded-2xl bg-white p-5 text-sm text-slate-600">Provider nei ekhono. /home-care/provider theke registration asbe.</p>}
  </section>}

  {tab==="prices"&&<section className="mt-4 rounded-2xl border bg-white p-5 shadow-sm">
   <h2 className="font-black">Price rule set (admin-configurable — hardcode na)</h2>
   <div className="mt-3 flex flex-wrap gap-2">
    <select className={inp} value={price.service} onChange={e=>setPrice({...price,service:e.target.value})}>
     {HC_SERVICES.map(s=><option key={s.id} value={s.id}>{s.en}</option>)}</select>
    <select className={inp} value={price.district} onChange={e=>setPrice({...price,district:e.target.value})}>
     <option value="">All districts</option>{BD_DISTRICTS.map(d=><option key={d}>{d}</option>)}</select>
    <input type="number" className={inp} placeholder="Base ৳" value={price.basePrice} onChange={e=>setPrice({...price,basePrice:e.target.value})}/>
    <input type="number" className={inp} placeholder="Travel ৳" value={price.travelFee} onChange={e=>setPrice({...price,travelFee:e.target.value})}/>
    <input type="number" className={inp} placeholder="Commission %" value={price.commissionRate} onChange={e=>setPrice({...price,commissionRate:e.target.value})}/>
    <button onClick={()=>act("priceRule",{...price,district:price.district||null})} className="rounded-xl bg-teal-700 px-4 py-2 font-black text-white">Set price</button>
   </div>
   <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
    {data.rules.map((r:any)=><p key={r.id} className="rounded-xl bg-teal-50 p-3 text-sm"><b>{r.service}</b>{r.district?` • ${r.district}`:""} — base ৳{r.basePrice}, travel ৳{r.travelFee}, commission {r.commissionRate}%</p>)}
   </div>
  </section>}

  {tab==="incidents"&&<section className="mt-4 space-y-2">
   {data.incidents.length?data.incidents.map((i:any)=><div key={i.id} className="rounded-2xl border bg-white p-4 text-sm shadow-sm">
    <p><b>{i.type}</b> • {i.severity} • <b>{i.status}</b> • reported by {i.reportedBy} • {new Date(i.createdAt).toLocaleString("en-GB")}</p>
    <p className="text-slate-700">{i.note}</p>{i.resolution&&<p className="text-teal-800">Resolution: {i.resolution}</p>}
    {i.status==="OPEN"&&<button onClick={()=>{const resolution=prompt("Resolution likhun");if(resolution)act("incidentResolve",{id:i.id,status:"RESOLVED",resolution});}}
     className="mt-2 rounded-xl bg-teal-700 px-3 py-2 font-bold text-white">Resolve</button>}
   </div>):<p className="rounded-2xl bg-white p-5 text-sm text-slate-600">Incident nei. Bhalo!</p>}
  </section>}

  {tab==="payouts"&&<section className="mt-4 space-y-2">
   {data.payments.length?data.payments.map((pay:any)=><div key={pay.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-white p-4 text-sm shadow-sm">
    <p>Gross ৳{pay.gross} • Commission ৳{pay.commission} • <b>Provider ৳{pay.providerPayable}</b> • {pay.method} • <b>{pay.status}</b></p>
    {pay.status!=="PAID"&&<button onClick={()=>act("payout",{paymentId:pay.id})} className="rounded-xl bg-teal-700 px-3 py-2 font-bold text-white">Mark paid</button>}
   </div>):<p className="rounded-2xl bg-white p-5 text-sm text-slate-600">Payment nei ekhono — visit complete hole hisab ekhane asbe.</p>}
  </section>}
 </main>;
}
