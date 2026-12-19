"use client";
import {useEffect,useState} from "react";import Link from "next/link";import {useParams} from "next/navigation";
const card="rounded-3xl border border-white/70 bg-white/95 shadow-sm";
export default function SecurityPage(){const {id}=useParams<{id:string}>();const [logs,setLogs]=useState<any[]>([]);const [loading,setLoading]=useState(true);const [err,setErr]=useState("");
useEffect(()=>{fetch(`/api/hospitals/${id}/security`,{credentials:"include"}).then(r=>r.json()).then(d=>{if(d.error)setErr(d.error);else setLogs(d.logs||[])}).catch(()=>setErr("Network error")).finally(()=>setLoading(false))},[id]);
return <main className="mx-auto max-w-3xl px-4 py-6 pb-20"><Link href="/hospital" className="text-sm font-semibold text-blue-700">← Dashboard</Link>
<h1 className="mt-2 text-2xl font-bold">Security & audit log</h1>
<div className={`${card} mt-4 space-y-3 p-5 text-sm`}><p>✅ Sole owner is protected from suspend / remove / demote.</p><p>✅ Invite defaults to Receptionist, not Owner.</p><p>✅ Owner login email is never shown on the public hospital page.</p>
<div className="flex flex-wrap gap-2"><Link href="/dashboard/profile/security" className="rounded-2xl bg-blue-600 px-4 py-2 font-bold text-white">Change password / account security</Link><Link href={`/hospital/${id}/team`} className="rounded-2xl border border-blue-200 px-4 py-2 font-bold text-blue-700">Team access</Link></div>
<p className="text-slate-500">Use a long unique password. Two-factor authentication depends on the account security page; if it is not offered there, do not share this login.</p></div>
<h2 className="mt-6 text-lg font-bold">Recent activity</h2>{err&&<p className="mt-2 text-sm text-red-600">{err}</p>}
{loading?<div className="mt-3 h-24 animate-pulse rounded-3xl bg-slate-100"/>:<div className="mt-3 space-y-2">{logs.map(l=><div key={l.id} className={`${card} p-3 text-sm`}><b>{l.action}</b> · {l.resource||""}<p className="text-xs text-slate-500">{new Date(l.createdAt).toLocaleString("en-GB")} · IP {l.ipAddress||"-"}</p></div>)}{logs.length===0&&<p className={`${card} p-6 text-center text-sm`}>No audit activity yet.</p>}</div>}
</main>}
