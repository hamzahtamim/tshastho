"use client";
import BackHeader from "@/components/BackHeader";
import { useEffect, useState } from "react";
import { SCREENING_QUESTIONS } from "@/lib/blood-screening";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HeartHandshake, Loader2 } from "lucide-react";
import { GROUPS, DISTRICTS, divisionOf } from "@/lib/bd-locations";
import { useAuth } from "@/hooks/useAuth";
import AuthGateSkeleton from "@/components/blood-bank/AuthGateSkeleton";
import { saveNext, clearNext } from "@/lib/post-login";
import { useLanguage } from "@/i18n/LanguageProvider";
import { tr6, dateLocale6 } from "@/lib/i18n6";
import { DONATION_GAP_DAYS, DONOR_LIMITS } from "@/lib/blood-rules";

const Q6: Record<string,[string,string]> = {"unwell": ["আজ কি জ্বর, সর্দি, কাশি, গলা ব্যথা আছে বা অসুস্থ লাগছে?", "Do you have fever, cold, cough, sore throat or feel unwell today?"], "antibiotics": ["আপনি কি অ্যান্টিবায়োটিক খাচ্ছেন, বা গত ৭ দিনে শেষ করেছেন?", "Are you taking antibiotics, or finished a course in the last 7 days?"], "vaccine": ["গত ৪ সপ্তাহে কি কোনো টিকা নিয়েছেন?", "Did you receive any vaccination in the last 4 weeks?"], "dental": ["গত সপ্তাহে কি দাঁত তোলা বা দাঁতের অপারেশন হয়েছে?", "Did you have a tooth extraction or dental surgery in the last week?"], "alcohol": ["গত ২৪ ঘণ্টায় কি মদ্যপান করেছেন?", "Did you drink alcohol in the last 24 hours?"], "tattoo": ["গত ৬ মাসে ট্যাটু, পিয়ার্সিং বা আকুপাংচার?", "Tattoo, piercing or acupuncture in the last 6 months?"], "surgery": ["গত ৬ মাসে বড় অপারেশন বা রক্ত নেওয়া হয়েছে?", "Major surgery or blood transfusion in the last 6 months?"], "pregnancy": ["গর্ভবতী, বুকের দুধ খাওয়াচ্ছেন, বা গত ৬ মাসে সন্তান হয়েছে?", "Pregnant, breastfeeding, or gave birth in the last 6 months?"], "illness": ["গুরুতর চলমান অসুখ আছে কি (হৃদরোগ, কিডনি, ক্যান্সার, অনিয়ন্ত্রিত ডায়াবেটিস, মৃগী)?", "Do you have a serious ongoing illness (heart, kidney, cancer, uncontrolled diabetes, epilepsy)?"], "malaria": ["গত ৪ সপ্তাহে জ্বর, ডেঙ্গু বা ম্যালেরিয়া হয়েছে, বা ম্যালেরিয়া-প্রবণ এলাকায় গেছেন?", "In the last 4 weeks did you have fever, dengue or malaria, or visit a malaria-prone area?"], "infection": ["কখনো HIV, হেপাটাইটিস B বা C পজিটিভ এসেছে কি?", "Have you ever tested positive for HIV, Hepatitis B or Hepatitis C?"]};
const inp = "w-full px-3 py-3 bg-white text-slate-900 placeholder:text-slate-400 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-red-400";

export default function DonatePage() {
  const { locale } = useLanguage() as any;
  const t = (b: string, e: string) => tr6(locale, b, e);
  const { user, loading: authLoading } = useAuth();
  useEffect(() => {
    if (authLoading) return;
    if (user) clearNext();
    else saveNext("/blood-bank/donate");
  }, [user, authLoading]);
  useEffect(() => {
    try {
      const r = new URLSearchParams(window.location.search).get("ref");
      if (r && r.length <= 40) localStorage.setItem("tsh_ref", r);
      const sc = new URLSearchParams(window.location.search).get("src");
      if (sc && /^[a-z0-9_-]{1,20}$/.test(sc)) localStorage.setItem("tsh_src", sc);
      const tm = (new URLSearchParams(window.location.search).get("team") || localStorage.getItem("tsh_team") || "").slice(0, 40);
      if (tm) {
        localStorage.setItem("tsh_team", tm);
        setF((p) => ({ ...p, team: p.team || tm }));
      }
    } catch {}
  }, []);
  const router = useRouter();
  const [f, setF] = useState({ bloodGroup: "", gender: "", district: "", upazila: "", area: "", lastDonationDate: "", showPhone: false, team: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState(false);
  const [sc, setSc] = useState<Record<string, boolean | undefined>>({});
  const [deferredUntil, setDeferredUntil] = useState("");
  const [registered, setRegistered] = useState(false);
  const [myId, setMyId] = useState("");
  const [copied, setCopied] = useState(false);
  const set = (k: string, v: any) => setF((p) => ({ ...p, [k]: v }));

  async function submit() {
    setErr("");
    if (!f.bloodGroup || !f.gender || !f.district) { setErr(t("রক্তের গ্রুপ, লিঙ্গ ও জেলা আবশ্যক","Blood group, gender and district are required")); return; }
    if (SCREENING_QUESTIONS.some((q) => typeof sc[q.id] !== "boolean")) { setErr(t("সব স্বাস্থ্য প্রশ্নের উত্তর দিন","Please answer all health questions")); return; }
    if (!ok) { setErr(t("দাতার শর্ত পূরণের বিষয়টি নিশ্চিত করুন","Please confirm you meet the donor requirements")); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/blood/donors", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, eligibleDeclared: ok, src: new URLSearchParams(window.location.search).get("src") || (() => { try { return localStorage.getItem("tsh_src") || undefined; } catch { return undefined; } })(), ref: new URLSearchParams(window.location.search).get("ref") || (() => { try { return localStorage.getItem("tsh_ref") || undefined; } catch { return undefined; } })(), screening: sc, division: divisionOf(f.district), lastDonationDate: f.lastDonationDate || null }),
      });
      const d = await r.json();
      if (!r.ok) { setErr(d.error || t("ব্যর্থ হয়েছে। আবার চেষ্টা করুন।","Failed. Please try again.")); return; }
      if (d.deferred?.until) { setDeferredUntil(String(d.deferred.until)); return; }
      try { localStorage.removeItem("tsh_ref"); localStorage.removeItem("tsh_src"); localStorage.removeItem("tsh_team"); } catch {} setMyId(d.donor?.id || ""); setRegistered(true);
    } catch { setErr(t("নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।","Network error. Please try again.")); } finally { setBusy(false); }
  }

  if (registered) {
    const shareUrl = typeof window !== "undefined" ? window.location.origin + "/blood-bank/donate?src=invite" + (myId ? "&ref=" + myId : "") + (f.team ? "&team=" + encodeURIComponent(f.team) : "") : "";
    const shareText = t("আমি Tshastho-তে রক্তদাতা হিসেবে নিবন্ধন করেছি। আপনিও যোগ দিয়ে জীবন বাঁচাতে সাহায্য করুন:","I just registered as a blood donor on Tshastho. Join me and help save lives:");
    const btn = "block w-full py-3 rounded-xl font-semibold text-sm text-white ";
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 shadow-xl max-w-sm w-full text-center">
          <h1 className="text-xl font-extrabold">{t("ধন্যবাদ, দাতা!","Thank you, donor!")}</h1>
            <p className="mt-1 text-sm text-slate-600">{t("আপনার প্রোফাইল আমাদের টিমের যাচাইয়ের অপেক্ষায় আছে। অনুমোদনের পর আপনি দাতাদের তালিকায় দেখা যাবেন এবং রক্তের অনুরোধ পাবেন।","Your profile is pending verification by our team. You will appear in the donor list and receive blood requests once approved.")}</p>
          <p className="text-sm text-slate-600 mt-2">{t("আপনি এখন দাতাদের তালিকায় আছেন। বন্ধুদের আমন্ত্রণ জানান, যাতে আরও রোগী দাতা খুঁজে পান।","You are now on the donor list. Invite friends so more patients can find a donor.")}</p>
          <div className="mt-5 space-y-2">
            <a href={"https://wa.me/?text=" + encodeURIComponent(shareText + " " + shareUrl)} target="_blank" rel="noopener noreferrer" className={btn + "bg-green-600"}>{t("WhatsApp-এ শেয়ার করুন","Share on WhatsApp")}</a>
            <a href={"https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(shareUrl)} target="_blank" rel="noopener noreferrer" className={btn + "bg-blue-600"}>{t("Facebook-এ শেয়ার করুন","Share on Facebook")}</a>
            <button type="button" onClick={() => { try { navigator.clipboard.writeText(shareUrl); setCopied(true); } catch {} }} className={btn + "bg-slate-700"}>{copied ? t("লিংক কপি হয়েছে","Link copied") : t("লিংক কপি করুন","Copy link")}</button>
            <button type="button" onClick={() => router.push("/blood-bank/me")} className="block w-full py-3 rounded-xl font-semibold text-sm border border-slate-300 text-slate-700">{t("আমার ড্যাশবোর্ডে যান","Go to my dashboard")}</button>
          </div>
        </div>
      </div>
    );
  }
  if (deferredUntil) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-8 shadow-xl max-w-sm w-full text-center">
        <h1 className="text-xl font-extrabold">{t("নিবন্ধনের জন্য ধন্যবাদ","Thank you for registering")}</h1>
        <p className="text-sm text-slate-600 mt-2">
          {new Date(deferredUntil).getFullYear() > 2100
            ? t("আপনার উত্তরের ভিত্তিতে আপনি রক্ত দিতে পারবেন না। সাহায্যের ইচ্ছার জন্য ধন্যবাদ।","Based on your answers you cannot donate blood. Thank you for your willingness to help.")
            : t("আপনার উত্তরের ভিত্তিতে এখন রক্ত দেওয়া যাবে না। {date}-এর পর আবার রক্ত দিতে পারবেন। ততদিন আপনাকে দাতাদের তালিকার বাইরে রাখা হবে।","Based on your answers you cannot donate right now. You can donate again after {date}. We will keep you off the donor list until then.").replace("{date}", new Date(deferredUntil).toLocaleDateString(dateLocale6(locale), { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" }))}
        </p>
        <Link href="/blood-bank" className="block bg-red-600 text-white font-bold py-3 rounded-xl mt-5">{t("ফিরে যান","Back")}</Link>
      </div>
    </div>
  );
  
  if (authLoading) return <AuthGateSkeleton title={t("রক্তদাতা হোন","Become a Donor")} />;
  if (!user) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-8 text-center shadow-xl max-w-sm w-full">
        <HeartHandshake className="mx-auto text-red-600 mb-3" size={40} />
        <h1 className="text-xl font-extrabold">{t("রক্তদাতা হোন","Become a Donor")}</h1>
        <p className="text-sm text-slate-500 mt-1 mb-5">{t("রক্তদাতা হিসেবে নিবন্ধনের জন্য লগইন করুন বা অ্যাকাউন্ট খুলুন। তারপর আপনাকে এখানেই ফিরিয়ে আনা হবে।","Please log in or create an account to register as a blood donor. After that you will be brought back here.")}</p>
        <Link href="/login" className="block bg-red-600 text-white font-bold py-3 rounded-xl">{t("লগইন করুন","Log in")}</Link>
        <Link href="/register" className="block mt-2 border border-red-600 text-red-600 font-bold py-3 rounded-xl">{t("অ্যাকাউন্ট খুলুন","Create account")}</Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 p-4 pb-24">
      <BackHeader title={t("রক্তদাতা হোন","Become a Donor")} className="-mx-4 -mt-4 mb-4" />
      <div className="max-w-md mx-auto bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
        <h1 className="text-2xl font-extrabold text-slate-900">{t("রক্তদাতা হোন","Become a Donor")}</h1>
        <p className="text-sm text-slate-500 mb-5">{t("অনুরোধ গ্রহণ না করা পর্যন্ত আপনার ফোন নম্বর গোপন থাকবে।","Your phone stays private until you accept a request.")}</p>

        <div className="-mt-4 mb-4" dir={locale==="ar"||locale==="ur"?"rtl":"ltr"}><p className="font-bold">{t("আমি কি রক্ত দিতে পারি?","Can I donate blood?")}</p><p className="text-sm text-slate-500">{t("৩০ সেকেন্ডের যোগ্যতা যাচাই","30-second eligibility check")}</p></div>

        <label className="text-xs font-bold text-slate-500 uppercase">{t("রক্তের গ্রুপ","Blood group")}</label>
        <div className="grid grid-cols-4 gap-2 mt-1 mb-4">
          {GROUPS.map((g) => (
            <button key={g.v} type="button" onClick={() => set("bloodGroup", g.v)}
              className={`py-2.5 rounded-full font-bold ${f.bloodGroup === g.v ? "bg-red-600 text-white" : "bg-slate-50 border border-slate-200 text-slate-700"}`}><bdi dir="ltr">{g.l}</bdi></button>
          ))}
        </div>

        <label className="text-xs font-bold text-slate-500 uppercase">{t("লিঙ্গ","Gender")}</label>
        <div className="grid grid-cols-2 gap-2 mt-1 mb-4">
          {[["MALE", t("পুরুষ","Male")], ["FEMALE", t("মহিলা","Female")]].map(([v, l]) => (
            <button key={v} type="button" onClick={() => set("gender", v)}
              className={`py-2.5 rounded-full font-bold ${f.gender === v ? "bg-red-600 text-white" : "bg-slate-50 border border-slate-200 text-slate-700"}`}>{l}</button>
          ))}
        </div>

        <div className="space-y-3">
          <select className={inp} value={f.district} onChange={(e) => set("district", e.target.value)}>
            <option value="">{t("জেলা বেছে নিন *","Select district *")}</option>
            {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
          </select>
          <input className={inp} placeholder={t("উপজেলা / থানা","Upazila / Thana")} value={f.upazila} onChange={(e) => set("upazila", e.target.value)} />
          <input className={inp} placeholder={t("এলাকা (ঐচ্ছিক)","Area (optional)")} value={f.area} onChange={(e) => set("area", e.target.value)} />
          <input className={inp} placeholder={t("টিম / ক্লাব / বিভাগ (ঐচ্ছিক)","Team / club / department (optional)")} maxLength={40} value={f.team} onChange={(e) => set("team", e.target.value)} />
          <div>
            <label className="text-xs font-bold text-slate-500">{t("শেষ রক্তদানের তারিখ (কখনো না দিলে খালি রাখুন)","Last donation date (leave empty if never)")}</label>
            <input type="date" max={new Date().toISOString().slice(0, 10)} className={inp} value={f.lastDonationDate} onChange={(e) => set("lastDonationDate", e.target.value)} />
            {(() => {
              if (!f.lastDonationDate || !f.gender) return null;
              const days = f.gender === "FEMALE" ? DONATION_GAP_DAYS.female : DONATION_GAP_DAYS.male;
              const next = new Date(new Date(f.lastDonationDate).getTime() + days * 86400000);
              return next.getTime() > Date.now() ? (<p className="text-xs text-amber-600 mt-1">{t("{date} থেকে আবার রক্ত দিতে পারবেন।","You can donate again from {date}.").replace("{date}", next.toLocaleDateString(dateLocale6(locale), { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" }))}</p>) : null;
            })()}
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={f.showPhone} onChange={(e) => set("showPhone", e.target.checked)} className="w-4 h-4 accent-red-600" />
            {t("গ্রহণের পর অনুরোধকারী আমার ফোন দেখতে পারবেন","Allow requesters to see my phone after I accept")}
          </label>
        </div>

        <div className="mt-4">
          <p className="text-xs font-bold text-slate-500 uppercase">{t("স্বাস্থ্য যাচাই","Health check")}</p>
          <p className="text-xs text-slate-400 mb-2">{t("আপনার উত্তর সংরক্ষণ করা হয় না। শুধু এখন রক্ত দিতে পারবেন কিনা তা রাখা হয়।","Your answers are not saved. We only keep whether you can donate now.")}</p>
          {SCREENING_QUESTIONS.map((q) => (
            <div key={q.id} className="py-2 border-b border-slate-100">
              <p className="text-sm text-slate-700">{Q6[q.id] ? t(Q6[q.id][0], Q6[q.id][1]) : q.text}</p>
              <div className="grid grid-cols-2 gap-2 mt-1.5">
                {[{ v: true, l: t("হ্যাঁ","Yes") }, { v: false, l: t("না","No") }].map((o) => (
                  <button key={o.l} type="button" onClick={() => setSc((p) => ({ ...p, [q.id]: o.v }))}
                    className={`py-1.5 rounded-full text-sm font-bold ${sc[q.id] === o.v ? "bg-red-600 text-white" : "bg-slate-50 border border-slate-200 text-slate-700"}`}>{o.l}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <label className="flex items-start gap-2 mt-4 text-xs text-slate-600">
          <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-0.5 accent-red-600" />
          <span>{t(`আমি নিশ্চিত করছি আমার বয়স ${DONOR_LIMITS.minAge}–${DONOR_LIMITS.maxAge} বছর, ওজন কমপক্ষে ${DONOR_LIMITS.minKg} কেজি এবং আমি সুস্থ আছি। বুঝেছি, প্রতিবার রক্ত দেওয়ার আগে ব্লাড ব্যাংক আমার হিমোগ্লোবিন ও রক্তচাপ যাচাই করবে।`,`I confirm I am ${DONOR_LIMITS.minAge}–${DONOR_LIMITS.maxAge} years old, weigh at least ${DONOR_LIMITS.minKg} kg and am in good health. I understand the blood bank will check my haemoglobin and blood pressure before every donation.`)}</span>
        </label>
        {err && <p className="text-sm text-red-600 mt-3">{err}</p>}
        <button onClick={submit} disabled={busy} className="mt-5 w-full bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 shadow-lg shadow-red-200 disabled:opacity-60 text-white font-bold py-3.5 rounded-full flex items-center justify-center gap-2">
          {busy && <Loader2 size={16} className="animate-spin" />} {t("দাতা হিসেবে নিবন্ধন করুন","Register as Donor")}
        </button>
      </div>
    </div>
  );
}
