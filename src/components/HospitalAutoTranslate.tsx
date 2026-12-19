"use client";

import { useEffect } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";
import hospitalBn from "@/i18n/hospital-bn";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const keys = Object.keys(hospitalBn).sort((a, b) => b.length - a.length);
const RE = new RegExp("(?<![A-Za-z])(?:" + keys.map(esc).join("|") + ")(?![A-Za-z])", "g");
const tr = (s: string) => s.replace(RE, (m) => hospitalBn[m] ?? m);
const BN = /[\u0980-\u09FF]/;

const orig = new WeakMap<Text, string>();
const out = new WeakMap<Text, string>();
const tracked = new Set<Text>();
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "NOSCRIPT"]);
const ATTRS = ["placeholder", "title"];
const LS_MISSING = "tsh_i18n_missing";
const LS_DEBUG = "tsh_i18n_debug";

let dbg = false;
let missing = new Set<string>();
let copyBtn: HTMLButtonElement | null = null;

function ls(fn: () => void) { try { fn(); } catch {} }
function saveMissing() {
  ls(() => localStorage.setItem(LS_MISSING, JSON.stringify([...missing])));
  if (copyBtn) copyBtn.textContent = `Copy missing (${missing.size})`;
}
function mountButtons() {
  if (copyBtn || !dbg) return;
  const wrap = document.createElement("div");
  wrap.setAttribute("data-no-translate", "1");
  wrap.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:99999;display:flex;gap:6px";
  const mk = (label: string, bg: string) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.style.cssText = `background:${bg};color:#fff;border:0;border-radius:12px;padding:8px 12px;font:600 12px system-ui`;
    return b;
  };
  copyBtn = mk(`Copy missing (${missing.size})`, "#2563eb");
  copyBtn.onclick = () => {
    const text = [...missing].sort().join("\n");
    navigator.clipboard.writeText(text).then(
      () => { copyBtn!.textContent = "Copied ✓"; setTimeout(saveMissing, 1500); },
      () => { copyBtn!.textContent = "Copy failed"; },
    );
  };
  const clr = mk("Clear", "#64748b");
  clr.onclick = () => { missing = new Set(); saveMissing(); };
  wrap.append(copyBtn, clr);
  document.body.appendChild(wrap);
}

function translatePass() {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      const p = (n as Text).parentElement;
      if (!p || SKIP.has(p.tagName) || p.closest(".doc, [data-no-translate]")) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  let added = false;
  for (const t of nodes) {
    const cur = t.nodeValue || "";
    if (!cur.trim() || out.get(t) === cur) continue;
    const nv = tr(cur);
    orig.set(t, cur);
    if (nv !== cur) { out.set(t, nv); t.nodeValue = nv; tracked.add(t); }
    else if (dbg) {
      const s = cur.replace(/\s+/g, " ").trim();
      if (/[A-Za-z]/.test(s) && !BN.test(s) && !/\d/.test(s) && s.length <= 80 && !missing.has(s)) { missing.add(s); added = true; }
    }
  }
  document.querySelectorAll("[placeholder],[title]").forEach((el) => {
    if (el.closest(".doc, [data-no-translate]")) return;
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (!v || el.getAttribute(`data-i18n-${a}-t`) === v) continue;
      const nv = tr(v);
      if (nv !== v) { el.setAttribute(`data-i18n-${a}-o`, v); el.setAttribute(`data-i18n-${a}-t`, nv); el.setAttribute(a, nv); }
      else if (dbg && /[A-Za-z]/.test(v) && !BN.test(v) && !/\d/.test(v) && v.length <= 80 && !missing.has(v)) { missing.add(v); added = true; }
    }
  });
  if (added) saveMissing();
}

function restorePass() {
  tracked.forEach((t) => {
    if (!t.isConnected) { tracked.delete(t); return; }
    if (out.get(t) === t.nodeValue) { t.nodeValue = orig.get(t) ?? t.nodeValue; out.delete(t); }
  });
  for (const a of ATTRS) {
    document.querySelectorAll(`[data-i18n-${a}-t]`).forEach((el) => {
      if (el.getAttribute(a) === el.getAttribute(`data-i18n-${a}-t`)) el.setAttribute(a, el.getAttribute(`data-i18n-${a}-o`) || "");
      el.removeAttribute(`data-i18n-${a}-t`);
      el.removeAttribute(`data-i18n-${a}-o`);
    });
  }
}


const EN_MAP: Record<string,string> = {
"কে request পাঠানো হয়েছে। Doctor accept করলে তালিকায় ACTIVE হবে।":" request sent. It will become ACTIVE when the doctor accepts.",
"Doctor এর license number দিয়ে request পাঠান। Doctor accept করলে hospital page এ দেখা যাবে।":"Send a request using the doctor's licence number. It will appear on the hospital page after the doctor accepts.",
"এখনো কোনো doctor যুক্ত হয়নি।":"No doctors added yet.",
"এ invitation email পাঠানো হয়েছে।":" invitation email sent.",
"এই Owner এর role কমাতে চান? Owner access চলে যাবে।":"Reduce this Owner's role? Owner access will be removed.",
"Member update হয়েছে।":"Member updated.","তার access বন্ধ হবে।":"Their access will stop.","Member suspend হয়েছে।":"Member suspended.","Member active হয়েছে।":"Member activated.",
"এই Owner কে সরাতে চান? ":"Remove this Owner? ","Member সরানো হয়েছে।":"Member removed.","Invite বাতিল হয়েছে।":"Invite cancelled.",
"Department যোগ হয়েছে।":"Department added.","যোগ হয়েছে।":" added.","Department update হয়েছে।":"Department updated.","patient page এ আর দেখাবে না।":"It will no longer show on the patient page.",
"Department বন্ধ হয়েছে।":"Department deactivated.","Department চালু হয়েছে।":"Department activated.",
"প্রতিটি শাখার department এখানে ঠিক করুন। এগুলো patient দের hospital page এ দেখাবে।":"Manage each branch's departments here. Patients will see them on the hospital page.",
"বাংলা নাম (optional)":"Bangla name (optional)","বাংলা নাম":"Bangla name","চাপ দিলেই যোগ হবে।":"Tap to add.","এই শাখায় এখনো কোনো department নেই।":"No departments at this branch yet.",
"Service যোগ হয়েছে।":"Service added.","Service update হয়েছে।":"Service updated.","Service বন্ধ হয়েছে।":"Service deactivated.","Service চালু হয়েছে।":"Service activated.",
"প্রতিটি শাখায় কী কী সেবা আছে (ICU, Ambulance, Lab ইত্যাদি) এখানে ঠিক করুন। Patient রা এগুলো দেখে hospital বেছে নেবে।":"Manage services at each branch (ICU, Ambulance, Lab etc.). Patients choose a hospital based on these.",
"শুধু JPG, PNG বা WebP ছবি দিন।":"Use a JPG, PNG or WebP image.","ছবি 2MB এর কম হতে হবে।":"Image must be under 2MB.",
"upload হয়েছে। এখন \"Save profile\" চাপুন।":" uploaded. Now press Save profile.",
"এই তথ্য patient দের কাছে hospital এর public page এ দেখাবে।":"Patients will see this on the hospital public page.",
"নাম বা license বদলাতে হলে Tshastho support এ যোগাযোগ করুন।":"Contact Tshastho support to change name or licence.",
"হাসপাতালের নাম (বাংলা)":"Hospital name (Bangla)","About (hospital সম্পর্কে)":"About the hospital",
"JPG, PNG বা WebP, সর্বোচ্চ 2MB।":"JPG, PNG or WebP, maximum 2MB.","অথবা logo link (https://...)":"Or logo link (https://...)",
"Cover photo (page এর উপরের বড় ছবি / list এর card ছবি)":"Cover photo (large page image / list card image)",
"Photo gallery (সর্বোচ্চ 12 টি)":"Photo gallery (maximum 12)","Hospital tour video link (YouTube ইত্যাদি, https://...)":"Hospital tour video link (YouTube etc., https://...)",
"Established year (যেমন 1995) — page এ 'N+ Years of Excellence' দেখাবে":"Established year (e.g. 1995)",
"FAQs (patient দের সাধারণ প্রশ্ন, সর্বোচ্চ 10 টি)":"FAQs (common patient questions, maximum 10)","প্রশ্ন":"Question","উত্তর":"Answer",
"Branch যোগ হয়েছে।":"Branch added.","Branch update হয়েছে।":"Branch updated.","এর doctor রা patient page এ দেখাবে না।":"Its doctors will no longer show on the patient page.",
"Branch deactivate হয়েছে।":"Branch deactivated.","Branch active হয়েছে।":"Branch activated.",
"আপনার hospital এর সব শাখা এক জায়গায় manage করুন।":"Manage all hospital branches in one place."
};
const EN_KEYS=Object.keys(EN_MAP).sort((a,b)=>b.length-a.length);
function enPass(){
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 const nodes:Text[]=[]; while(walker.nextNode())nodes.push(walker.currentNode as Text);
 for(const t of nodes){let cur=t.nodeValue||"";let nv=cur;for(const k of EN_KEYS)nv=nv.split(k).join(EN_MAP[k]);if(nv!==cur)t.nodeValue=nv;}
 document.querySelectorAll("[placeholder],[title]").forEach(el=>{for(const a of ATTRS){let v=el.getAttribute(a);if(!v)continue;let nv=v;for(const k of EN_KEYS)nv=nv.split(k).join(EN_MAP[k]);if(nv!==v)el.setAttribute(a,nv);}});
}

/** Translates hospital pages to Bangla (from src/i18n/hospital-bn.ts) when the language is bn.
 *  Add ?i18n=debug to a URL to collect untranslated strings (Copy missing button); ?i18n=off to stop. */
export default function HospitalAutoTranslate() {
  const { locale } = useLanguage();
  useEffect(() => {
    ls(() => {
      const q = new URLSearchParams(window.location.search).get("i18n");
      if (q === "debug") localStorage.setItem(LS_DEBUG, "1");
      if (q === "off") { localStorage.removeItem(LS_DEBUG); localStorage.removeItem(LS_MISSING); }
      dbg = localStorage.getItem(LS_DEBUG) === "1";
      if (dbg) { missing = new Set(JSON.parse(localStorage.getItem(LS_MISSING) || "[]")); mountButtons(); }
    });
    if (!dbg && copyBtn) { copyBtn.parentElement?.remove(); copyBtn = null; }
    if (locale !== "bn") { restorePass(); enPass(); const mo2=new MutationObserver(()=>enPass()); mo2.observe(document.body,{childList:true,subtree:true,characterData:true}); return ()=>mo2.disconnect(); }
    let raf = 0;
    const run = () => { raf = 0; translatePass(); };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(run); };
    run();
    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return () => { mo.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [locale]);
  return null;
}
