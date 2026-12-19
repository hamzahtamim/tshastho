"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
export default function AdminLayout({children}:{children:React.ReactNode}){
 const path=usePathname();
 return <div dir="ltr" className="min-h-screen">
  {path!=="/admin"&&<div className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b px-4 py-2 flex items-center gap-3">
   <Link href="/admin" className="px-3 py-1.5 rounded-full bg-slate-900 text-white text-sm font-bold">← Admin Home</Link>
   <span className="text-xs text-slate-400 truncate">{path}</span>
  </div>}
  {children}
 </div>;
}
