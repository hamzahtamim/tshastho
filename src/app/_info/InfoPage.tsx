"use client";
import Link from "next/link";
import { useLanguage } from "@/i18n/LanguageProvider";
import { tr6, bidi6 } from "@/lib/i18n6";
export type Sec=[string,string,string,string];
export default function InfoPage({titleBn,titleEn,introBn,introEn,sections}:{titleBn:string;titleEn:string;introBn:string;introEn:string;sections:Sec[]}){
 const {locale}=useLanguage() as any; const t=(bn:string,en:string)=>tr6(locale,bn,en);
 return <main className="mx-auto w-full max-w-4xl px-4 py-10">
  <section className="rounded-3xl bg-gradient-to-br from-blue-950 to-emerald-700 p-8 text-white">
   <h1 className="text-3xl font-black">{t(titleBn,titleEn)}</h1>
   <p className="mt-3 text-blue-50">{t(introBn,introEn)}</p>
   <a href="tel:999" className="mt-4 inline-block rounded-full bg-red-600 px-5 py-2 font-bold text-white">{t("জরুরি অবস্থায় কল করুন","In an emergency call")} <bdi dir="ltr">999</bdi></a>
  </section>
  <section className="mt-8 space-y-4">{sections.map(([hb,he,bb,be])=>(
   <article key={he} className="rounded-2xl bg-white p-6 shadow-sm"><h2 className="font-bold text-slate-900">{t(hb,he)}</h2>
   <p className="mt-2 text-sm leading-relaxed text-slate-600">{t(bb,be)}</p></article>))}
  </section>
  <nav className="mt-8 flex flex-wrap gap-3 text-sm font-semibold text-emerald-700">
   <Link href="/help">{t("সাহায্য","Help")}</Link><Link href="/faq">FAQ</Link>
   <Link href="/contact">{t("যোগাযোগ","Contact")}</Link><Link href="/privacy">{t("গোপনীয়তা","Privacy")}</Link>
   <Link href="/terms">{t("শর্তাবলি","Terms")}</Link><Link href="/wallet">{t("ওয়ালেট","Wallet")}</Link>
  </nav></main>;
}
