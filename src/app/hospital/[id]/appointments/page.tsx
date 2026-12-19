"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
const card="rounded-3xl border border-white/70 bg-white/95 shadow-sm";
const input="rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm";
const pad=(n:number)=>String(n).padStart(2,"0");
const iso=(d:Date)=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export default function AppointmentsPage(){
 const {id}=useParams<{id:string}>();
 const [month,setMonth]=useState(()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),1)});
 const [sel,setSel]=useState(()=>iso(new Date()));
 const [items,setItems]=useState<any[]>([]); const [branches,setBranches]=useState<any[]>([]);
 const [branch,setBranch]=useState(""); const [loading,setLoading]=useState(true); const [err,setErr]=useState(""); const [busy,setBusy]=useState("");
 const from=iso(month); const to=iso(new Date(month.getFullYear(),month.getMonth()+1,0));
 const load=useCallback(async()=>{setLoading(true);try{
  const q=new URLSearchParams({from,to}); if(branch)q.set("branchId",branch);
  const r=await fetch(`/api/hospitals/${id}/queue?${q}`,{credentials:"include"}); const d=await r.json();
  if(!r.ok) throw new Error(d.message||d.error||"Could not load appointments");
  setItems(d.items||[]); setBranches(d.branches||[]); setErr("");
 }catch(e:any){setErr(e.message||"Network error")}finally{setLoading(false)}},[id,from,to,branch]);
 useEffect(()=>{load()},[load]);
 const days=useMemo(()=>{const n=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();const first=new Date(month.getFullYear(),month.getMonth(),1).getDay();return [...Array(first).fill(null),...Array.from({length:n},(_,i)=>iso(new Date(month.getFullYear(),month.getMonth(),i+1)))]},[month]);
 const byDay=(d:string)=>items.filter(x=>x.date===d);
 const rows=byDay(sel);
 async function act(x:any,action:string){
  const body:any={action};
  if(action==="RESCHEDULE"){const date=window.prompt("New date (YYYY-MM-DD)",sel);if(!date)return;const time=window.prompt("New time (HH:MM)",x.time||"10:00");if(time===null)return;body.date=date;if(time)body.time=time;}
  else if(!window.confirm(action==="CANCEL"?"Cancel this appointment?":"Mark no-show?"))return;
  setBusy(x.id);try{const r=await fetch(`/api/hospitals/${id}/queue/${x.id}`,{method:"PATCH",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)setErr(d.message||d.error||"Action failed");await load()}finally{setBusy("")}
 }
 const move=(n:number)=>setMonth(m=>new Date(m.getFullYear(),m.getMonth()+n,1));
 return <main className="mx-auto max-w-4xl px-4 py-6 pb-20">
  <Link href="/hospital" className="text-sm font-semibold text-blue-700">← Dashboard</Link>
  <div className="mt-2 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Appointments calendar</h1><p className="text-sm text-slate-600">Future bookings, reschedule, cancel and no-show. Today&apos;s live queue is separate.</p></div>
  <div className="flex gap-2"><Link href={`/hospital/${id}/queue`} className="rounded-2xl border border-blue-200 px-4 py-2 text-sm font-bold text-blue-700">Today queue</Link><button onClick={load} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Refresh</button></div></div>
  {err&&<p className="mt-3 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
  <div className={`${card} mt-4 p-4`}>
   <div className="flex flex-wrap items-center justify-between gap-3">
    <div className="flex items-center gap-2"><button onClick={()=>move(-1)} className="rounded-xl border px-3 py-1.5 font-bold">←</button><h2 className="text-lg font-bold">{month.toLocaleDateString("en-GB",{month:"long",year:"numeric"})}</h2><button onClick={()=>move(1)} className="rounded-xl border px-3 py-1.5 font-bold">→</button>
    <button onClick={()=>{const d=new Date();setMonth(new Date(d.getFullYear(),d.getMonth(),1));setSel(iso(d))}} className="rounded-xl bg-blue-50 px-3 py-1.5 text-sm font-bold text-blue-700">Today</button></div>
    <select value={branch} onChange={e=>setBranch(e.target.value)} className={input}><option value="">All branches</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
   </div>
   {loading?<div className="mt-4 grid grid-cols-7 gap-1">{Array.from({length:35}).map((_,i)=><div key={i} className="h-16 animate-pulse rounded-2xl bg-slate-100"/>)}</div>:
   <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs">
    {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><div key={d} className="py-1 font-bold text-slate-500">{d}</div>)}
    {days.map((d,i)=>d?<button key={d} onClick={()=>setSel(d)} className={`min-h-16 rounded-2xl border p-1.5 text-left ${sel===d?"border-blue-600 bg-blue-50":"border-slate-100 bg-white"}`}>
      <span className="font-bold">{Number(d.slice(8))}</span>
      {byDay(d).length>0&&<span className="mt-1 block rounded-full bg-blue-600 px-1.5 py-0.5 text-center font-bold text-white">{byDay(d).length} appt</span>}
      {byDay(d).slice(0,2).map((x:any)=><span key={x.id} className="mt-0.5 block truncate text-[10px] text-slate-600">{x.time} {x.patientName}</span>)}
    </button>:<div key={i}/>)}
   </div>}
  </div>
  <section className={`${card} mt-4 p-4`}><h2 className="font-bold">{sel} · {rows.length} appointment(s)</h2>
   {!loading&&rows.length===0&&<p className="mt-3 text-sm text-slate-500">No appointments this day.</p>}
   <div className="mt-3 space-y-2">{rows.map(x=><div key={x.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 p-3">
    <div><p className="font-bold">{x.patientName} <span className="text-xs text-slate-500">Token #{x.tokenNo} · {x.time}</span></p>
    <p className="text-xs text-slate-500">{x.doctorName} · {x.specialty} · {x.branchName} · {x.status} · {x.queueStatus}</p></div>
    {!x.cancelled&&<div className="flex gap-1.5">
     <button disabled={busy===x.id} onClick={()=>act(x,"RESCHEDULE")} className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">Reschedule</button>
     <button disabled={busy===x.id} onClick={()=>act(x,"CANCEL")} className="rounded-xl bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 disabled:opacity-50">Cancel</button>
     <button disabled={busy===x.id} onClick={()=>act(x,"NO_SHOW")} className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 disabled:opacity-50">No-show</button>
    </div>}
   </div>)}</div>
  </section>
 </main>;
}
