"use client";
/* eslint-disable @typescript-eslint/no-namespace */
// Tee — Tshastho AI healthcare companion widget (Phase 1)
// Install: copy public/tee/* to your public/tee/, this file to src/components/,
// then add <TeeWidget /> in src/app/layout.tsx (install-tee.py does it for you).
import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { usePathname, useRouter } from "next/navigation";
import TeeAlive, { TeeMode } from "./TeeAlive";
import { useLanguage } from "@/i18n/LanguageProvider";
import { tr6 } from "@/lib/i18n6";

declare global {
  namespace React {
    namespace JSX {
      interface IntrinsicElements {
        "model-viewer": any;
      }
    }
  }
}

const LINKS = {
  doctor: "/doctors",
  pharmacy: "/medicines",
  diagnostics: "/diagnostics",
  hospitals: "/hospitals",
  ambulance: "/ambulance",
  bloodDonate: "/blood-bank/donate",
};

type Msg = { who: "bot" | "user"; text: string; route?: string };

// Chips are derived from the current language at render time (see `actions`
// below) — BN chips/replies are fully Bangla, EN fully English, and toggling
// the language swaps them instantly with no mixed-language leftovers.
const ACTIONS_BN: [string, string | null, string][] = [
  ["👨‍⚕️ ডাক্তার বুকিং", LINKS.doctor, "ডাক্তার বুকিংয়ের পেজে নিয়ে যাচ্ছি। কোন বিশেষজ্ঞ দরকার বললে খুঁজতে সাহায্য করব।"],
  ["💊 ওষুধ অর্ডার", LINKS.pharmacy, "ওষুধ অর্ডার করতে ফার্মেসি পেজে যান। প্রেসক্রিপশন থাকলে সেখানে আপলোড করা যাবে।"],
  ["🧪 পরীক্ষা বুকিং", LINKS.diagnostics, "ডায়াগনস্টিক পরীক্ষা বুকিংয়ের পেজে নিয়ে যাচ্ছি।"],
  ["🩸 রক্তদাতা", LINKS.bloodDonate, "রক্তদাতা হিসেবে নিবন্ধন করুন। আপনার রক্ত, কারও নতুন জীবন ❤️"],
  ["🚑 অ্যাম্বুলেন্স", LINKS.ambulance, "জরুরি হলে দেরি না করে এখনই 999-এ কল করুন বা নিকটস্থ হাসপাতালে যান।"],
  ["📄 রিপোর্ট বুঝতে চাই", null, "রিপোর্টের ছবি/লেখা পাঠান — সহজ বাংলায় বুঝিয়ে দেব। তবে রোগ নির্ণয় বা প্রেসক্রিপশন দেব না; সেটা ডাক্তারের কাজ।"],
];

const ACTIONS_EN: [string, string | null, string][] = [
  ["👨‍⚕️ Doctor booking", LINKS.doctor, "Taking you to the doctor booking page. Tell me which specialist you need and I'll help you find one."],
  ["💊 Order medicine", LINKS.pharmacy, "Go to the pharmacy page to order medicine. If you have a prescription, you can upload it there."],
  ["🧪 Test booking", LINKS.diagnostics, "Taking you to the diagnostic test booking page."],
  ["🩸 Blood donor", LINKS.bloodDonate, "Register as a blood donor. Your blood, someone's new life ❤️"],
  ["🚑 Ambulance", LINKS.ambulance, "In an emergency, don't wait — call 999 now or go to the nearest hospital."],
  ["📄 Explain my report", null, "Send a photo or the text of your report — I'll explain it in simple words. But I won't diagnose or prescribe; that's the doctor's job."],
];

const PHARMACY_ACTIONS_BN: [string, string | null, string][] = [
  ["🧾 বিক্রি", "/pharmacy/pos", "বিক্রির পেজ খুলছি — বারকোড স্ক্যান করে বা নাম লিখে বিক্রি করুন।"],
  ["📦 অর্ডার", "/pharmacy/orders", "ফার্মেসির অর্ডারের পেজে নিয়ে যাচ্ছি।"],
  ["📄 প্রেসক্রিপশন যাচাই", "/pharmacy/prescriptions", "অপেক্ষমাণ প্রেসক্রিপশন যাচাইয়ের পেজ খুলছি।"],
  ["⚠️ কম মজুত", "/pharmacy/stock-alerts", "কম মজুত / মজুত শেষের তালিকা দেখুন।"],
  ["💰 বকেয়া", "/pharmacy/dues", "ক্রেতার বকেয়া আর সরবরাহকারীর পাওনা আলাদা করে দেখুন।"],
  ["📊 অর্থ হিসাব", "/pharmacy/finance", "অর্থের ব্যালেন্স আর খতিয়ান দেখুন।"],
];

const PHARMACY_ACTIONS_EN: [string, string | null, string][] = [
  ["🧾 POS sale", "/pharmacy/pos", "Opening POS — scan a barcode or type a name to make a sale."],
  ["📦 Orders", "/pharmacy/orders", "Taking you to the pharmacy orders page."],
  ["📄 Rx Verify", "/pharmacy/prescriptions", "Opening the pending prescription verification page."],
  ["⚠️ Low Stock", "/pharmacy/stock-alerts", "See the low stock / out of stock list."],
  ["💰 Dues", "/pharmacy/dues", "See customer dues and supplier payables separately."],
  ["📊 Finance", "/pharmacy/finance", "See the finance balance and ledger."],
];
// Dhaka time onujayi greeting — raat 11 tay good morning na
function dhakaHour(): number {
  try {
    return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "numeric", hourCycle: "h23" }).format(new Date())) % 24;
  } catch { return -1; }
}
function dhakaGreetingEn(): string {
  const h = dhakaHour();
  if (h >= 5 && h < 12) return "Good morning";
  if (h >= 12 && h < 16) return "Good afternoon";
  if (h >= 16 && h < 19) return "Good evening";
  if (h >= 19 && h < 23) return "Good evening";
  return "Good night";
}
function dhakaGreeting(): string {
  try {
    const h = dhakaHour();
    if (h < 0) return "আসসালামু আলাইকুম";
    if (h >= 5 && h < 12) return "শুভ সকাল";
    if (h >= 12 && h < 16) return "শুভ দুপুর";
    if (h >= 16 && h < 19) return "শুভ বিকেল";
    if (h >= 19 && h < 23) return "শুভ সন্ধ্যা";
    return "শুভ রাত্রি";
  } catch { return "আসসালামু আলাইকুম"; }
}
const POSE = {
  wave: "/tee/tee-wave.png", thankyou: "/tee/tee-thankyou.png", love: "/tee/tee-love.png",
  pointing: "/tee/tee-pointing.png", thinking: "/tee/tee-thinking.png", helping: "/tee/tee-helping.png",
  jumping: "/tee/tee-jumping.png", emergency: "/tee/tee-emergency.png", medicine: "/tee/tee-medicine.png",
  report: "/tee/tee-report.png", phone: "/tee/tee-phone.png", sleepy: "/tee/tee-sleepy.png",
  listening: "/tee/tee-listening.png", talking: "/tee/tee-talking.png", idle: "/tee/tee-idle.png",
};
const ACTION_MODES: TeeMode[] = ["talk", "helping", "thinking", "love", "emergency", "thinking"];
const EMERGENCY = ["buk betha", "বুকে ব্যথা", "shashkoshto", "শ্বাসকষ্ট", "stroke", "স্ট্রোক", "rokto porche", "রক্ত পড়ছে", "oggan", "অজ্ঞান", "chest pain", "breathing"];

function TeeWidgetInner({ isPharmacy = false, raised = false }: { isPharmacy?: boolean; raised?: boolean }) {
  const { locale } = useLanguage();
  const bn = locale === "bn";
  const [open, setOpen] = useState(false);
  const [show3d, setShow3d] = useState(false);
  const [mode, setMode] = useState<TeeMode>("wave");
  const MODE_PNG: Record<string, string> = { wave: POSE.wave, idle: POSE.idle, talk: POSE.talking,
    walk: POSE.wave, jump: POSE.jumping, love: POSE.love, thankyou: POSE.thankyou,
    thinking: POSE.thinking, sleepy: POSE.sleepy, emergency: POSE.emergency,
    pointing: POSE.pointing, helping: POSE.helping };
  const pose = MODE_PNG[mode] || POSE.wave;
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [roam, setRoam] = useState(18);
  const [jumping, setJumping] = useState(false);
  // Only the bubble's index is state; its text is derived from the current
  // language on every render, so toggling BN/EN swaps the visible bubble
  // instantly instead of leaving the old language up until the next act.
  const [bubbleIdx, setBubbleIdx] = useState<number | null>(0);
  const [bubbleTick, setBubbleTick] = useState(0);
  const [bubbleOn, setBubbleOn] = useState(true);
  const [walking, setWalking] = useState(false);
  const [facing, setFacing] = useState(1);
  const greeted = useRef(false);
  useEffect(() => { greeted.current = false; setMsgs([]); }, [locale]);
  const router = useRouter();
  const [listening, setListening] = useState(false);
  const go = (r: string) => { setOpen(false); router.push(r); };
  const [farLeft, setFarLeft] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const tr = (b: string, e: string) => tr6(locale, b, e);
  const zipActs = (bnArr: [string,string|null,string][], enArr: [string,string|null,string][]) =>
    enArr.map((en,i)=>[tr(bnArr[i][0],en[0]), en[1], tr(bnArr[i][2],en[2])] as [string,string|null,string]);
  const actions = isPharmacy ? zipActs(PHARMACY_ACTIONS_BN,PHARMACY_ACTIONS_EN) : zipActs(ACTIONS_BN,ACTIONS_EN);

  const actsBn: [TeeMode, string][] = [
    ["wave", dhakaGreeting()],
    ["talk", "সাহায্য লাগবে? আমাকে বলুন!"],
    ["jump", "ডাক্তার, ওষুধ, পরীক্ষা — সব আছে!"],
    ["love", "আপনি সুস্থ থাকুন, আমি আছি ❤️"],
    ["spin", "আমাকে ঘুরিয়ে দেখুন 🔄"],
    ["dance", "আপনি সুস্থ থাকুন, আমি আছি ❤️"],
    ["stretch", dhakaHour() >= 5 && dhakaHour() < 12 ? "সকালে একটু হাঁটাহাঁটি করুন 🌞" : "একটু হাঁটাহাঁটি করুন 🌿"],
    ["sit", "বসে একটু গল্প করি?"],
    ["doctor", isPharmacy ? "প্রেসক্রিপশন যাচাই বাকি আছে?" : "ডাক্তারের অ্যাপয়েন্টমেন্ট লাগবে?"],
    ["blood", isPharmacy ? "কম মজুত দেখবেন?" : "রক্তদাতা হতে চান? ❤️"],
    ["pointing", "এখানে চাপ দিন 👆"],
  ];
  const actsEn: [TeeMode, string][] = [
    ["wave", dhakaGreetingEn()],
    ["talk", "Need help? Just ask me!"],
    ["jump", "Doctors, medicines, tests — all here!"],
    ["love", "Stay healthy, I'm with you ❤️"],
    ["spin", "Tap me for a spin 🔄"],
    ["dance", "Stay healthy, I'm with you ❤️"],
    ["stretch", dhakaHour() >= 5 && dhakaHour() < 12 ? "A short morning walk? 🌞" : "Time for a short walk 🌿"],
    ["sit", "Shall we chat a little?"],
    ["doctor", isPharmacy ? "Any Rx left to verify?" : "Need a doctor appointment?"],
    ["blood", isPharmacy ? "Check low stock?" : "Want to donate blood? ❤️"],
    ["pointing", "Tap here 👆"],
  ];
  const acts: [TeeMode, string][] = actsEn.map((en,i)=>[en[0], i===0 ? `${tr(actsBn[i][1], en[1])}! Tee 💙` : tr(actsBn[i][1], en[1])]);
  const bubble = bubbleIdx === null ? "" : acts[bubbleIdx % acts.length][1];
  const showBubble = (idx: number | null) => {
    setBubbleIdx(idx);
    if (idx !== null) setBubbleTick((n) => n + 1);
  };

  useEffect(() => {
    boxRef.current?.scrollTo({ top: boxRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, open]);

  // Bubble kichukhon pore nijei lukay — page er content dhake rakhe na.
  // Keyed by index/tick, not by text: a language toggle re-derives the text
  // in place without restarting the hide timer or the pop animation.
  useEffect(() => {
    if (bubbleIdx === null) { setBubbleOn(false); return; }
    setBubbleOn(true);
    const id = setTimeout(() => setBubbleOn(false), 3500);
    return () => clearTimeout(id);
  }, [bubbleIdx, bubbleTick]);

  // Escape: panel / 3D bondho
  useEffect(() => {
    if (!open && !show3d) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setShow3d(false); setOpen(false); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, show3d]);

  const speak = (t: string) => {
    try {
      if (!("speechSynthesis" in window)) return;
      const clean = t.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, "").replace(/tshastho\.com\S*/g, "");
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = "bn-BD"; u.rate = 1.05;
      const v = speechSynthesis.getVoices().find((x) => x.lang.startsWith("bn"));
      if (v) u.voice = v;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch { /* voice optional */ }
  };
  const add = (t: string, who: Msg["who"] = "bot", route?: string) => {
    setMsgs((m) => [...m, { who, text: t, route }]);
    if (who === "bot") speak(t);
  };

  // Tee jibonto: pose bodlay, kotha bole, page er niche diye hete beray.
  // Intervals only advance the bubble index; the text itself is derived
  // from `bn` at render, so no timer closure can resurrect a stale language.
  useEffect(() => {
    if (open) { setRoam(14); showBubble(null); setWalking(false); setFarLeft(false); return; }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let i = bubbleIdx ?? 0;
    let stopId: ReturnType<typeof setTimeout> | undefined;
    const actId = setInterval(() => {
      i = (i + 1) % acts.length;
      setMode(acts[i][0]);
      showBubble(i);
    }, 6500);
    const walkId = setInterval(() => {
      const w = btnRef.current?.offsetWidth ?? 190;
      const max = Math.max(14, Math.min(window.innerWidth < 640 ? 14 : 220, window.innerWidth - w - 14));
      setRoam((prev) => {
        const next = 14 + Math.random() * (max - 14);
        setFacing(next > prev ? -1 : 1);
        setFarLeft(next > (window.innerWidth - w) / 2);
        return next;
      });
      setWalking(true);
      setMode("walk");
      showBubble(null);
      stopId = setTimeout(() => { setWalking(false); setMode("wave"); showBubble(0); }, 3600);
    }, 21000);
    return () => { clearInterval(actId); clearInterval(walkId); clearTimeout(stopId); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, bn, isPharmacy]);

  // Account khulle / login hole Tee nije theke thank you bole
  useEffect(() => {
    const welcome = (msg: string) => {
      greeted.current = true;
      setOpen(true);
      setMode("thankyou");
      setTimeout(() => setMode("talk"), 3400);
      add(msg);
    };
    const params = new URLSearchParams(window.location.search);
    if (params.get("tee") === "welcome" || localStorage.getItem("tee-welcome") === "1") {
      localStorage.removeItem("tee-welcome");
      welcome("ধন্যবাদ! 🎉 আপনার account তৈরি হয়ে গেছে। আমি Tee, এখন থেকে প্রতিটা page-এ আপনার পাশে আছি। Doctor, ওষুধ, test — যা লাগবে বলুন!");
      return;
    }
    // Supabase login thakle prothombar dhonnobad janay
    const loggedIn = Object.keys(localStorage).some((k) => k.startsWith("sb-") && k.endsWith("-auth-token"));
    if (loggedIn && !localStorage.getItem("tee-greeted-user")) {
      localStorage.setItem("tee-greeted-user", "1");
      welcome("আসসালামু আলাইকুম! ধন্যবাদ Tshastho-তে আসার জন্য 💙 আমি Tee, সাহায্য লাগলে আমাকে ডাকুন!");
    }
    // Signup code theke chaile: window.dispatchEvent(new Event("tee:welcome"))
    const onWelcome = () => welcome("ধন্যবাদ! 🎉 আপনার account তৈরি হয়ে গেছে। আমি Tee, প্রতিটা page-এ আপনার পাশে আছি!");
    window.addEventListener("tee:welcome", onWelcome);
    return () => window.removeEventListener("tee:welcome", onWelcome);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const poseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashMode = (m: TeeMode, ms = 3200) => {
    setMode(m);
    if (poseTimer.current) clearTimeout(poseTimer.current);
    poseTimer.current = setTimeout(() => setMode("idle"), ms);
  };

  const toggle = () => {
    setOpen((o) => !o);
    if (!greeted.current) {
      greeted.current = true;
      flashMode("jump", 2200);
      add(`${({hi:"नमस्कार",ar:"مساء الخير",ur:"دوپہر بخیر",ms:"Selamat tengah hari"} as any)[locale] || tr(dhakaGreeting(), dhakaGreetingEn())}! ${tr("আমি Tee","I'm Tee")} 💙\n${isPharmacy ? tr("ফার্মেসির বিক্রি, অর্ডার, প্রেসক্রিপশন, মজুত, বকেয়া — কোনটা লাগবে বলুন!","Pharmacy POS, orders, Rx, stock, dues — tell me what you need!") : tr("আজকে কীভাবে সাহায্য করতে পারি?","How can I help you today?")}`);
    }
  };

  const localReply = (raw: string) => {
    const low = raw.toLowerCase();
    setMode("thinking");
    setTimeout(() => {
      flashMode("talk", 4200);
      if (EMERGENCY.some((w) => low.includes(w))) {
        flashMode("emergency", 5200);
        add("⚠️ এটি জরুরি হতে পারে। দেরি না করে এখনই 999-এ কল করুন বা নিকটস্থ হাসপাতালে যান। আমি chat-এ আটকে রাখব না।");
      } else if (/dhonnobad|ধন্যবাদ|thank/.test(low)) {
        flashMode("thankyou", 4200);
        add("আপনাকেও অনেক ধন্যবাদ! 💙 সুস্থ থাকুন, আমি সবসময় পাশে আছি।");
      } else if (/bhalobasha|ভালোবাসা|love|heart|❤️/.test(low)) {
        flashMode("love", 4200);
        add("আমিও আপনাকে ভালোবাসি! ❤️ আপনার সুস্থতাই আমার আনন্দ।");
      } else if (/ghum|ঘুম|sleep/.test(low)) {
        flashMode("sleepy", 4600);
        add("শুভ রাত্রি 🌙 ভালো ঘুম সুস্থতার ওষুধ। দরকার হলে আমি জেগেই আছি!");
      } else if (/phone|call|app|কল/.test(low)) {
        flashMode("talk", 4200);
        add("আমি তো আপনার ফোনেই আছি! 📱 Doctor, ওষুধ, test — যা লাগবে বলুন।");
      } else if (/doctor|ডাক্তার|specialist/.test(low)) {
        flashMode("talk", 4200);
        add("ঠিক আছে — কোন সমস্যার জন্য doctor দরকার বলুন, সঠিক specialist খুঁজতে সাহায্য করছি। Diagnosis আমি দেব না, সেটা ডাক্তারই করবেন।");
      } else if (/blood|রক্ত|donor/.test(low)) {
        flashMode("love", 4200);
        add("রক্তদাতা হতে register করুন: tshastho.com/blood-bank/donate\nআপনার রক্ত, কারও নতুন জীবন ❤️");
      } else if (/report|রিপোর্ট/.test(low)) {
        flashMode("thinking", 4200);
        add("Report-এর ছবি/লেখা পাঠান — সহজ বাংলায় বুঝিয়ে দেব। তবে diagnosis বা prescription দেব না; সেটা ডাক্তারের কাজ।");
      } else if (/oshudh|ওষুধ|medicine|pharmacy/.test(low)) {
        flashMode("helping", 4200);
        add("ওষুধের নাম লিখুন বা prescription পাঠান — pharmacy থেকে order করতে সাহায্য করছি।");
      } else if (/3d|model|ghurao|ঘোরাও/.test(low)) {
        add("আমাকে 360° ঘুরিয়ে দেখুন! 🧸");
        setShow3d(true);
      } else {
        add("বুঝেছি 💙 Doctor booking, ওষুধ, test, blood donor বা ambulance — কোনটা দরকার বলুন, আমি সঠিক জায়গায় নিয়ে যাচ্ছি।");
      }
    }, 800);
  };


  // Phase 2: real Bangla AI via /api/tee-chat, safe local fallback
  const reply = async (raw: string) => {
    setMode("thinking");
    try {
      const res = await fetch("/api/tee-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: raw }),
      });
      const data = await res.json();
      if (data?.reply) {
        flashMode((data.mode as TeeMode) || "talk", 4600);
        add(data.reply, "bot", data.route || undefined);
        return;
      }
      localReply(raw);
    } catch {
      localReply(raw);
    }
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    add(t, "user");
    setText("");
    reply(t);
  };

  // "Hey Tee" wake word: mic on korle Tee shunte thake, naam shunlei jege othe
  // tee-voice: mic chapun -> bolun -> thamle nijei pathay. "Hey Tee" bolar dorkar nei.
  const wakeRef = useRef<any>(null);
  const mic = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return add("এই browser-এ voice input নেই — লিখে পাঠান, আমি আছি 💙");
    if (wakeRef.current) { try { wakeRef.current.stop(); } catch { /* ignore */ } return; }
    try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
    const r = new SR();
    r.lang = "bn-BD"; r.continuous = false; r.interimResults = true; r.maxAlternatives = 1;
    let heard = "";
    r.onresult = (e: any) => {
      let t = "";
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      heard = t; setText(t);
    };
    r.onerror = (e: any) => {
      if (e?.error === "not-allowed" || e?.error === "service-not-allowed")
        add("mic-এর অনুমতি দিন: browser-এর address bar-এর পাশে mic চালু করুন 🎤");
    };
    r.onend = () => {
      wakeRef.current = null; setListening(false);
      const t = heard.trim();
      if (t) { setText(""); add(t, "user"); reply(t); }
    };
    wakeRef.current = r;
    try { r.start(); setListening(true); } catch { wakeRef.current = null; setListening(false); }
  };

  // Page chharle / Tee lukale mic ar voice bondho
  useEffect(() => () => {
    try { wakeRef.current?.stop(); wakeRef.current = null; } catch { /* ignore */ }
    try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
  }, []);

  return (
    <>
      <style>{`
        @keyframes tee-bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
        @keyframes tee-jump{0%,100%{transform:translateY(0) scale(1)}30%{transform:translateY(-34px) scale(1.06) rotate(-4deg)}55%{transform:translateY(0) scale(.96)}75%{transform:translateY(-16px) rotate(3deg)}}
        @keyframes tee-wiggle{0%,100%{transform:rotate(0)}25%{transform:rotate(-6deg)}75%{transform:rotate(6deg)}}
        .tee-btn{transition:right 3.5s ease-in-out}
        .tee-btn.tee-jumping{animation:tee-jump .9s ease-in-out 2}
        .tee-btn:hover img{animation:tee-wiggle .5s ease-in-out}
        /* Tee z 9999; modal/drawer z-[10050] — modal sobsomoy Tee-r upore */
        .tee-btn{position:fixed;right:2px;bottom:0;width:208px;height:264px;border:0;border-radius:0;
          background:transparent;cursor:pointer;padding:0;overflow:visible;z-index:9999;pointer-events:none;
          transition:right 3.6s cubic-bezier(.45,.05,.35,1);animation:tee-sway 3.2s ease-in-out infinite;transform-origin:50% 92%}
        .tee-btn img{width:100%;height:100%;object-fit:contain;object-position:bottom center;display:block;
          filter:drop-shadow(0 14px 14px rgba(0,60,100,.30))}
        .tee-btn.tee-walking{animation:tee-walkbob .7s ease-in-out infinite}
        @keyframes tee-sway{0%,100%{transform:rotate(-1.6deg) translateY(0)}50%{transform:rotate(1.6deg) translateY(-5px)}}
        @keyframes tee-walkbob{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-4px) rotate(1deg)}}
        .tee-hit{position:absolute;inset:0 4% 0;pointer-events:auto}
        .tee-btn.tee-raised{bottom:calc(152px + env(safe-area-inset-bottom))}
        .tee-bubble{position:absolute;right:164px;bottom:206px;width:max-content;max-width:190px;background:#fff;color:#0b3b5e;
          font-size:13px;font-weight:650;line-height:1.35;padding:9px 12px;border-radius:16px 16px 4px 16px;
          box-shadow:0 10px 28px rgba(0,60,100,.22);animation:tee-pop .45s ease both;pointer-events:auto;text-align:left}
        @keyframes tee-pop{0%{transform:scale(.7) translateY(8px);opacity:0}100%{transform:scale(1) translateY(0);opacity:1}}
        @media(max-width:640px){.tee-btn{width:148px;height:188px;bottom:0}.tee-bubble{right:118px;bottom:158px;max-width:158px;font-size:12px}}
        .tee-panel{position:fixed;right:14px;bottom:272px;width:min(372px,calc(100vw - 32px));
          height:min(560px,calc(100vh - 300px));background:#fff;border-radius:22px;z-index:9999;
          box-shadow:0 18px 50px rgba(0,0,0,.28);display:flex;flex-direction:column;overflow:hidden;
          font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
        .tee-head{background:linear-gradient(120deg,#0875ce,#06a7b4 55%,#20bd82);color:#fff;
          padding:12px 16px;display:flex;align-items:center;gap:12px}
        .tee-head img{width:56px;height:68px;flex:0 0 auto;object-fit:contain;object-position:bottom center;
          filter:drop-shadow(0 6px 8px rgba(0,0,0,.25))}
        .tee-msgs{flex:1;overflow:auto;padding:14px;background:#f7fbf9}
        .tee-msg{max-width:85%;padding:10px 12px;border-radius:14px;margin:8px 0;line-height:1.45;white-space:pre-wrap;font-size:14px}
        .tee-bot{background:#e7f6ee;border-bottom-left-radius:4px}
        .tee-user{background:#dbeafe;margin-left:auto;border-bottom-right-radius:4px}
        .tee-actions{display:flex;flex-wrap:wrap;gap:8px;padding:10px 12px;border-top:1px solid #e5eee9}
        .tee-actions button{border:1px solid #16a34a;color:#15803d;background:#fff;border-radius:999px;padding:7px 11px;cursor:pointer;font-size:13px}
        .tee-input{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #e5eee9}
        .tee-input input{flex:1;border:1px solid #cbd5e1;border-radius:999px;padding:10px 13px;min-width:0}
        .tee-input button{border:0;border-radius:50%;width:42px;height:42px;background:#16a34a;color:#fff;cursor:pointer;flex:0 0 42px}
        .tee-go{display:block;margin-top:8px;border:0;border-radius:999px;background:#16a34a;color:#fff;padding:8px 16px;font-weight:600;font-size:13px;cursor:pointer}
        .tee-note{font-size:11px;color:#64748b;padding:0 14px 10px}
        .tee-3d{position:fixed;inset:0;background:rgba(6,30,50,.55);z-index:10000;display:grid;place-items:center;padding:18px}
        .tee-3d-card{background:#fff;border-radius:24px;width:min(560px,100%);overflow:hidden}
        .tee-3d-card model-viewer{width:100%;height:min(520px,62vh);background:linear-gradient(#fff,#f4fbff)}
        /* tee-premium */
        .tee-bubble{right:0;left:auto;bottom:calc(100% + 4px);max-width:200px}
        .tee-btn.tee-far .tee-bubble{right:auto;left:0;border-radius:16px 16px 16px 4px}
        .tee-btn{width:160px;height:204px;bottom:8px}
        .tee-panel{bottom:224px;height:min(560px,calc(100dvh - 240px))}
        @media(max-width:767px){
          .tee-btn{width:92px;height:118px;bottom:calc(68px + env(safe-area-inset-bottom))}
          .tee-bubble{max-width:138px;font-size:11.5px;padding:6px 9px;pointer-events:auto}
          .tee-btn.tee-open{width:60px;height:76px}
          .tee-panel{right:8px;left:8px;width:auto;bottom:calc(148px + env(safe-area-inset-bottom));height:min(560px,calc(100dvh - 160px - env(safe-area-inset-bottom)))}
          .tee-head{padding:6px 12px}
          .tee-head img{width:40px;height:48px;flex:0 0 auto}
          .tee-msgs{min-height:80px}
          .tee-actions{gap:6px;padding:8px 10px}
          .tee-actions button{padding:5px 9px;font-size:12px}
          .tee-input{padding:8px 10px}
          .tee-input input{font-size:16px}
          .tee-input input::placeholder{font-size:12px}
        }
      `}</style>

      <button ref={btnRef} className={`tee-btn${raised ? " tee-raised" : ""}${open ? " tee-open" : ""}${farLeft ? " tee-far" : ""}${jumping ? " tee-jumping" : ""}${walking ? " tee-walking" : ""}`} style={{ right: roam }} onClick={toggle} aria-label={open ? (tr("Tee বন্ধ করুন", "Close Tee")) : (tr("Tee খুলুন", "Open Tee"))} aria-expanded={open}>
        {!open && bubble && bubbleOn && <span className="tee-bubble" key={bubbleTick}>{bubble}</span>}
        <span className="tee-hit">
          <span style={{ position: "absolute", left: "16%", right: "16%", bottom: 6, height: 18,
            borderRadius: "50%", background: "radial-gradient(ellipse, rgba(0,50,90,.35), transparent 70%)" }} />
          <TeeAlive mode={walking ? "walk" : mode} facing={walking ? facing : 1} />
        </span>
      </button>

      {open && (
        <section className="tee-panel" aria-label="Tee chat">
          <div className="tee-head">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pose} alt="Tee" width={56} height={68} decoding="async" />
            <div>
              <b style={{ fontSize: 17 }}>Tee</b>
              <small style={{ display: "block", opacity: 0.92 }}>{tr("Tshastho AI · আমি সাহায্য করতে আছি", "Tshastho AI · I'm here to help")}</small>
            </div>
            <button
              onClick={() => setShow3d(true)}
              style={{ marginInlineStart: "auto", border: "1px solid rgba(255,255,255,.7)", background: "transparent", color: "#fff", borderRadius: 999, padding: "6px 12px", cursor: "pointer" }}
            >
              Tee
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={tr("Tee বন্ধ করুন", "Close Tee")}
              title={tr("বন্ধ করুন (Esc)", "Close (Esc)")}
              style={{ border: "1px solid rgba(255,255,255,.7)", background: "rgba(255,255,255,.15)", color: "#fff", borderRadius: "50%", width: 32, height: 32, flex: "0 0 32px", cursor: "pointer", fontSize: 15, lineHeight: 1 }}
            >
              ✕
            </button>
          </div>
          <div className="tee-msgs" ref={boxRef}>
            {msgs.map((m, i) => (
              <div key={i} className={`tee-msg tee-${m.who}`}>
                {m.text}
                {m.route && (
                  <button type="button" className="tee-go" onClick={() => go(m.route!)}>{tr("খুলুন", "Open")} <span className="arrow-next" aria-hidden="true">→</span></button>
                )}
              </div>
            ))}
          </div>
          <div className="tee-actions">
            {actions.map(([label, url, r], idx) => (
              <button
                key={label}
                onClick={() => {
                  add(label, "user");
                  flashMode("pointing", 900);
                  setTimeout(() => flashMode(ACTION_MODES[idx % ACTION_MODES.length], 4200), 900);
                  add(r);
                  if (url) setTimeout(() => { if (isPharmacy) go(url); else window.open(url, "_blank"); }, 700);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <form className="tee-input" onSubmit={send}>
            <button type="button" onClick={mic} title={tr("কণ্ঠ", "Voice")} style={listening ? { background: "#dc2626" } : undefined}>{listening ? "⏹" : "🎤"}</button>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={listening ? (tr("শুনছি… বলুন 🎤", "Listening… speak 🎤")) : (tr("বাংলায় লিখুন…", "Type in English…"))} />
            <button type="submit" title={tr("পাঠান", "Send")}>➤</button>
          </form>
          <div className="tee-note">{tr("Tee রোগ নির্ণয় বা প্রেসক্রিপশন দেয় না — চূড়ান্ত সিদ্ধান্ত ডাক্তারের। জরুরি অবস্থায় 999-এ কল করুন।", "Tee doesn't diagnose or prescribe — the final decision is the doctor's. In an emergency, call 999.")}</div>
        </section>
      )}

      {show3d && (
        <div className="tee-3d" onClick={() => setShow3d(false)}>
          <Script type="module" src="https://unpkg.com/@google/model-viewer/dist/model-viewer.min.js" strategy="afterInteractive" />
          <div className="tee-3d-card" onClick={(e) => e.stopPropagation()}>
            <model-viewer
              src="/tee/tee.glb"
              alt="Tee, the Tshastho plush healthcare mascot"
              camera-controls
              auto-rotate
              auto-rotate-delay="800"
              rotation-per-second="18deg"
              shadow-intensity="0.8"
              camera-orbit="0deg 78deg 6.2m" field-of-view="28deg"
            />
            <div style={{ padding: 14, textAlign: "center", fontFamily: "system-ui,sans-serif" }}>
              <b>Tee</b> · {tr("টেনে ঘোরান, চিমটি দিয়ে জুম করুন 🧸", "Drag to spin, pinch to zoom 🧸")}
              <div>
                <button
                  onClick={() => setShow3d(false)}
                  style={{ marginTop: 10, border: 0, borderRadius: 999, padding: "9px 20px", background: "#0875ce", color: "#fff", cursor: "pointer" }}
                >
                  {tr("বন্ধ করুন", "Close")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Tee shudhu patient + public page e. Doctor/owner/staff/admin panel e dekha jabe na.
const HIDE_TEE = /^\/(doctor|diagnostic|hospital|staff|admin)(\/|$)/;

export default function TeeWidget() {
  const path = usePathname() || "";
  if (HIDE_TEE.test(path)) return null;
  return <TeeWidgetInner isPharmacy={path.startsWith("/pharmacy")} raised={/^\/(medicines|cart|checkout)(\/|$)/.test(path)} />;
}
