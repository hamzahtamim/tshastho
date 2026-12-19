"use client";
import { usePathname } from "next/navigation";
import HomeFooter from "@/components/home/HomeFooter";
export default function PublicFooter(){
 const path=usePathname()||"/";
 if(/^\/(doctor|diagnostic|pharmacy|admin|dashboard|login|register)(\/|$)/.test(path)) return null;
 return <HomeFooter hotline={process.env.NEXT_PUBLIC_SUPPORT_PHONE||""} />;
}
