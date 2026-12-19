"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
const card="rounded-3xl border border-white/70 bg-white/95 shadow-sm";
const input="rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm";
const btn="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50";
const today=()=>new Date().toISOString().slice(0,10);
export default function HrPage(){
 const {id}=useParams<{id:string}>();
 const [tab,setTab]=useState("directory"); const [data,setData]=useState<any>(null); const [loading,setLoading]=useState(true);
 const [err,setErr]=useState(""); const [msg,setMsg]=useState(""); const [q,setQ]=useState(""); const [month,setMonth]=useState(today().slice(0,7));
 const [memberId,setMemberId]=useState(""); const [designation,setDesignation]=useState(""); const [salary,setSalary]=useState("");
 const [date,setDate]=useState(today()); const [status,setStatus]=useState("PRESENT"); const [checkIn,setCheckIn]=useState("09:00"); const [checkOut,setCheckOut]=useState("17:00");
 const [startTime,setStart]=useState("09:00"); const [endTime,setEnd]=useState("17:00");
 const [fromDate,setFrom]=useState(today()); const [toDate,setTo]=useState(today()); const [reason,setReason]=useState("");
 const [gross,setGross]=useState(""); const [deduction,setDeduction]=useState("0"); const [bonus,setBonus]=useState("0");
 const load=useCallback(async()=>{setLoading(true);try{const r=await fetch(`/api/hospitals/${id}/hr?month=${month}`,{credentials:"include"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not load HR");setData(d);setErr("");if(!memberId&&d.members?.[0])setMemberId(d.members[0].id)}catch(e:any){setErr(e.message||"Network error")}finally{setLoading(false)}},[id,month]); // eslint-disable-line
 useEffect(()=>{load()},[load]);
 async function post(body:any){setErr("");setMsg("");const r=await fetch(`/api/hospitals/${id}/hr`,{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok){setErr(d.error||"Save failed");return}setMsg("Saved ✓");load()}
 const members=data?.members||[]; const name=(mid:string)=>members.find((m:any)=>m.id===mid)?.user?.name||"Staff";
 const profile=(mid:string)=>(data?.profiles||[]).find((p:any)=>p.memberId===mid);
 const rows=members.filter((m:any)=>!q||`${m.user?.name} ${m.user?.email} ${m.role}`.toLowerCase().includes(q.toLowerCase()));
 const csv=(file:string,head:string,lines:string[])=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([[head,...lines].join("\n")],{type:"text/csv"}));a.download=file;a.click()};
 const staffSelect=<select value={memberId} onChange={e=>setMemberId(e.target.value)} className={input}>{members.map((m:any)=><option key={m.id} value={m.id}>{m.user?.name} · {m.role}</option>)}</select>;
 const tabs=[["directory","Directory"],["attendance","Attendance"],["roster","Roster / shifts"],["leave","Leave"],["payroll","Payroll"]];
 return <main className="mx-auto max-w-4xl px-4 py-6 pb-20">
  <Link href="/hospital" className="text-sm font-semibold text-blue-700">← Dashboard</Link>
  <h1 className="mt-2 text-2xl font-bold">Staff HR</h1>
  <p className="text-sm text-slate-600">Directory, salary profile, attendance, roster, leave approval and payroll.</p>
  <div className="mt-4 flex flex-wrap gap-2">{tabs.map(([k,l])=><button key={k} onClick={()=>setTab(k)} className={`rounded-2xl px-4 py-2 text-sm font-bold ${tab===k?"bg-blue-600 text-white":"bg-white text-slate-700"}`}>{l}</button>)}
  <input type="month" value={month} onChange={e=>setMonth(e.target.value)} className={input}/></div>
  {err&&<p className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">{err}</p>}
  {msg&&<p className="mt-3 rounded-2xl bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700">{msg}</p>}
  {loading&&<div className="mt-4 space-y-2">{[1,2,3].map(i=><div key={i} className="h-20 animate-pulse rounded-3xl bg-slate-100"/>)}</div>}
  {!loading&&tab==="directory"&&<>
   <div className={`${card} mt-4 flex flex-wrap gap-2 p-4`}><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search staff" className={`${input} flex-1`}/>
   <button onClick={()=>csv("hospital-staff.csv","Name,Email,Role,Designation,Salary",rows.map((m:any)=>[m.user?.name,m.user?.email,m.role,profile(m.id)?.designation||"",profile(m.id)?.salary||0].join(",")))} className={btn}>Export CSV</button>
   <Link href={`/hospital/${id}/team`} className="rounded-2xl border border-blue-200 px-4 py-2 text-sm font-bold text-blue-700">Invite / manage team</Link></div>
   <div className={`${card} mt-3 flex flex-wrap items-end gap-2 p-4`}><label className="text-xs font-bold">Staff{staffSelect}</label>
   <input value={designation} onChange={e=>setDesignation(e.target.value)} placeholder="Designation" className={input}/>
   <input value={salary} onChange={e=>setSalary(e.target.value)} placeholder="Monthly salary ৳" type="number" className={input}/>
   <button disabled={!memberId} onClick={()=>post({kind:"profile",memberId,designation,salary:Number(salary)||0})} className={btn}>Save salary profile</button></div>
   <div className="mt-3 space-y-2">{rows.map((m:any)=><div key={m.id} className={`${card} flex flex-wrap justify-between gap-2 p-4`}><div><p className="font-bold">{m.user?.name}</p><p className="text-xs text-slate-500">{m.user?.email} · {profile(m.id)?.designation||"No designation"}</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">{m.role} · {m.status}{profile(m.id)?` · ৳${Number(profile(m.id).salary).toLocaleString()}`:""}</span></div>)}
   {rows.length===0&&<p className={`${card} p-6 text-center text-sm text-slate-600`}>No staff found.</p>}</div></>}
  {!loading&&tab==="attendance"&&<>
   <div className={`${card} mt-4 flex flex-wrap items-end gap-2 p-4`}>{staffSelect}<input type="date" value={date} onChange={e=>setDate(e.target.value)} className={input}/>
   <select value={status} onChange={e=>setStatus(e.target.value)} className={input}><option>PRESENT</option><option>ABSENT</option><option>LEAVE</option><option>LATE</option></select>
   <label className="text-xs font-bold">In<input type="time" value={checkIn} onChange={e=>setCheckIn(e.target.value)} className={input}/></label>
   <label className="text-xs font-bold">Out<input type="time" value={checkOut} onChange={e=>setCheckOut(e.target.value)} className={input}/></label>
   <button disabled={!memberId} onClick={()=>post({kind:"attendance",memberId,date,status,checkIn,checkOut})} className={btn}>Save attendance</button></div>
   <List rows={(data?.attendance||[]).map((x:any)=>`${x.date} · ${name(x.memberId)} · ${x.status} · ${x.checkIn||"-"}–${x.checkOut||"-"}`)} empty="No attendance this month."/></>}
  {!loading&&tab==="roster"&&<>
   <div className={`${card} mt-4 flex flex-wrap items-end gap-2 p-4`}>{staffSelect}<input type="date" value={date} onChange={e=>setDate(e.target.value)} className={input}/>
   <label className="text-xs font-bold">Start<input type="time" value={startTime} onChange={e=>setStart(e.target.value)} className={input}/></label>
   <label className="text-xs font-bold">End<input type="time" value={endTime} onChange={e=>setEnd(e.target.value)} className={input}/></label>
   <button disabled={!memberId} onClick={()=>post({kind:"roster",memberId,date,startTime,endTime})} className={btn}>Add shift</button></div>
   <List rows={(data?.roster||[]).map((x:any)=>`${x.date} · ${name(x.memberId)} · ${x.startTime}–${x.endTime}`)} empty="No shifts this month."/></>}
  {!loading&&tab==="leave"&&<>
   <div className={`${card} mt-4 flex flex-wrap items-end gap-2 p-4`}>{staffSelect}
   <label className="text-xs font-bold">From<input type="date" value={fromDate} onChange={e=>setFrom(e.target.value)} className={input}/></label>
   <label className="text-xs font-bold">To<input type="date" value={toDate} onChange={e=>setTo(e.target.value)} className={input}/></label>
   <input value={reason} onChange={e=>setReason(e.target.value)} placeholder="Reason" className={input}/>
   <button disabled={!memberId} onClick={()=>post({kind:"leave",memberId,fromDate,toDate,reason})} className={btn}>Add leave request</button></div>
   <div className="mt-3 space-y-2">{(data?.leaves||[]).map((x:any)=><div key={x.id} className={`${card} flex flex-wrap justify-between gap-2 p-4`}><p className="text-sm"><b>{name(x.memberId)}</b> · {x.fromDate} → {x.toDate} · {x.status}<br/><span className="text-slate-500">{x.reason||""}</span></p>
   {x.status==="PENDING"&&<div className="flex gap-2"><button onClick={()=>post({kind:"leave-status",id:x.id,status:"APPROVED"})} className={btn}>Approve</button><button onClick={()=>post({kind:"leave-status",id:x.id,status:"REJECTED"})} className="rounded-2xl bg-slate-100 px-4 py-2 text-sm font-bold">Reject</button></div>}</div>)}
   {(data?.leaves||[]).length===0&&<p className={`${card} p-6 text-center text-sm`}>No leave requests.</p>}</div></>}
  {!loading&&tab==="payroll"&&<>
   <div className={`${card} mt-4 flex flex-wrap items-end gap-2 p-4`}>{staffSelect}
   <input value={gross} onChange={e=>setGross(e.target.value)} placeholder="Gross ৳" type="number" className={input}/>
   <input value={bonus} onChange={e=>setBonus(e.target.value)} placeholder="Bonus ৳" type="number" className={input}/>
   <input value={deduction} onChange={e=>setDeduction(e.target.value)} placeholder="Deduction ৳" type="number" className={input}/>
   <button disabled={!memberId} onClick={()=>post({kind:"payroll",memberId,month,gross:Number(gross)||Number(profile(memberId)?.salary||0),bonus:Number(bonus)||0,deduction:Number(deduction)||0})} className={btn}>Save payroll</button>
   <button onClick={()=>csv(`payroll-${month}.csv`,"Staff,Month,Gross,Bonus,Deduction,Net,Status",(data?.payroll||[]).map((x:any)=>[name(x.memberId),x.month,x.gross,x.bonus,x.deduction,x.net,x.status].join(",")))} className="rounded-2xl border border-blue-200 px-4 py-2 text-sm font-bold text-blue-700">Export CSV</button></div>
   <div className="mt-3 space-y-2">{(data?.payroll||[]).map((x:any)=><div key={x.id} className={`${card} flex flex-wrap justify-between gap-2 p-4`}><p className="text-sm"><b>{name(x.memberId)}</b> · {x.month} · Gross ৳{Number(x.gross).toLocaleString()} + Bonus ৳{Number(x.bonus).toLocaleString()} − Deduction ৳{Number(x.deduction).toLocaleString()} = <b>Net ৳{Number(x.net).toLocaleString()}</b> · {x.status}</p>
   {x.status!=="PAID"&&<button onClick={()=>post({kind:"payroll-status",id:x.id,status:"PAID"})} className={btn}>Mark paid</button>}</div>)}
   {(data?.payroll||[]).length===0&&<p className={`${card} p-6 text-center text-sm`}>No payroll this month.</p>}</div></>}
 </main>;
}
function List({rows,empty}:{rows:string[];empty:string}){return <div className="mt-3 space-y-2">{rows.map((r,i)=><p key={i} className={`${card} p-4 text-sm`}>{r}</p>)}{rows.length===0&&<p className={`${card} p-6 text-center text-sm`}>{empty}</p>}</div>}
