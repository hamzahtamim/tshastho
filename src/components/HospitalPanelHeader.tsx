"use client";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
export default function HospitalPanelHeader(){
  const {user,loading}=useAuth();
  return <header className="sticky top-0 z-50 border-b border-blue-100 bg-white/95 backdrop-blur">
    <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4">
      <Link href="/hospital" className="flex items-center gap-2 font-black text-blue-950"><img src="/logo.png" alt="Tshastho" className="h-9 w-auto object-contain"/><span className="hidden sm:inline">Hospital Panel</span></Link>
      <nav className="ml-auto flex items-center gap-2 text-sm font-bold">
        <Link href="/hospital" className="rounded-full bg-blue-50 px-3 py-2 text-blue-700">Dashboard</Link>
        <Link href="/hospitals" className="hidden rounded-full px-3 py-2 text-slate-700 sm:inline">Public site</Link>
        <Link href="/dashboard" className="hidden rounded-full px-3 py-2 text-slate-700 md:inline">My account</Link>
        {loading ? <span className="h-9 w-24 animate-pulse rounded-full bg-slate-100" aria-label="Checking account"/> :
         user ? <><span className="hidden max-w-[160px] truncate rounded-full bg-slate-100 px-3 py-2 text-slate-800 lg:inline">{user.name||"Hospital"}</span>
         <button type="button" className="rounded-full bg-red-50 px-3 py-2 text-red-700">Log Out</button></> :
         <Link href="/login" className="rounded-full bg-blue-600 px-3 py-2 text-white">Log in</Link>}
      </nav>
    </div></header>;
}
