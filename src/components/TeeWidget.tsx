"use client";
// Tee — Tshastho AI healthcare companion widget (Phase 1)
// Install: copy public/tee/* to your public/tee/, this file to src/components/,
// then add <TeeWidget /> in src/app/layout.tsx (install-tee.py does it for you).
import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { usePathname, useRouter } from "next/navigation";
import TeeAlive, { TeeMode } from "./TeeAlive";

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

const ACTIONS: [string, string | null, string][] = [
  ["👨‍⚕️ Doctor booking", LINKS.doctor, "Doctor booking-এর পেজে নিয়ে যাচ্ছি। কোন specialist দরকার বললে খুঁজতে সাহায্য করব।"],
  ["💊 ওষুধ order", LINKS.pharmacy, "ওষুধ order করতে pharmacy পেজে যান। Prescription থাকলে সেখানে upload করা যাবে।"],
  ["🧪 Test booking", LINKS.diagnostics, "Diagnostic test booking-এর পেজে নিয়ে যাচ্ছি।"],
  ["🩸 Blood donor", LINKS.bloodDonate, "রক্তদাতা হিসেবে register করুন। আপনার রক্ত, কারও নতুন জীবন ❤️"],
  ["🚑 Ambulance", LINKS.ambulance, "জরুরি হলে দেরি না করে এখনই 999-এ কল করুন বা নিকটস্থ হাসপাতালে যান।"],
  ["📄 Report বুঝতে চাই", null, "Report-এর ছবি/লেখা পাঠান — সহজ বাংলায় বুঝিয়ে দেব। তবে diagnosis বা prescription দেব না; সেটা ডাক্তারের কাজ।"],
];

const POSE = {
  wave: "/tee/tee-wave.png", thankyou: "/tee/tee-thankyou.png", love: "/tee/tee-love.png",
  pointing: "/tee/tee-pointing.png", thinking: "/tee/tee-thinking.png", helping: "/tee/tee-helping.png",
  jumping: "/tee/tee-jumping.png", emergency: "/tee/tee-emergency.png", medicine: "/tee/tee-medicine.png",
  report: "/tee/tee-report.png", phone: "/tee/tee-phone.png", sleepy: "/tee/tee-sleepy.png",
  listening: "/tee/tee-listening.png", talking: "/tee/tee-talking.png", idle: "/tee/tee-idle.png",
};
const ACTION_MODES: TeeMode[] = ["talk", "helping", "thinking", "love", "emergency", "thinking"];
const EMERGENCY = ["buk betha", "বুকে ব্যথা", "shashkoshto", "শ্বাসকষ্ট", "stroke", "স্ট্রোক", "rokto porche", "রক্ত পড়ছে", "oggan", "অজ্ঞান", "chest pain", "breathing"];

function TeeWidgetInner() {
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
  const [bubble, setBubble] = useState("আসসালামু আলাইকুম! আমি Tee 💙");
  const [walking, setWalking] = useState(false);
  const [facing, setFacing] = useState(1);
  const greeted = useRef(false);
  const router = useRouter();
  const [listening, setListening] = useState(false);
  const go = (r: string) => { setOpen(false); router.push(r); };
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    boxRef.current?.scrollTo({ top: boxRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, open]);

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

  // Tee jibonto: pose bodlay, kotha bole, page er niche diye hete beray
  useEffect(() => {
    if (open) { setRoam(14); setBubble(""); return; }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const acts: [TeeMode, string][] = [
      ["wave", "আসসালামু আলাইকুম! আমি Tee 💙"],
      ["talk", "সাহায্য লাগবে? আমাকে বলুন!"],
      ["jump", "Doctor, ওষুধ, test — সব আছে!"],
      ["love", "আপনি সুস্থ থাকুন, আমি আছি ❤️"],
      ["spin", "আমাকে ঘুরিয়ে দেখুন 🔄"],
      ["dance", "আপনি সুস্থ থাকুন, আমি আছি ❤️"],
      ["stretch", "সকালে একটু হাঁটাহাঁটি করুন 🌞"],
      ["sit", "বসে একটু গল্প করি?"],
      ["doctor", "Doctor appointment লাগবে?"],
      ["blood", "রক্তদাতা হতে চান? ❤️"],
      ["pointing", "এখানে click করুন 👆"],
    ];
    let i = 0;
    const actId = setInterval(() => {
      i = (i + 1) % acts.length;
      setMode(acts[i][0]);
      setBubble(acts[i][1]);
    }, 6500);
    const walkId = setInterval(() => {
      const max = Math.max(14, Math.min(360, window.innerWidth - 190));
      setRoam((prev) => {
        const next = 14 + Math.random() * (max - 14);
        setFacing(next > prev ? -1 : 1);
        return next;
      });
      setWalking(true);
      setMode("walk");
      setBubble("");
      setTimeout(() => { setWalking(false); setMode("wave"); setBubble("আমি Tee 💙"); }, 3600);
    }, 21000);
    return () => { clearInterval(actId); clearInterval(walkId); };
  }, [open]);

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
      add("আসসালামু আলাইকুম! আমি Tee 💙\nআজকে কীভাবে সাহায্য করতে পারি?");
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
        .tee-btn{position:fixed;right:2px;bottom:0;width:208px;height:264px;border:0;border-radius:0;
          background:transparent;cursor:pointer;padding:0;overflow:visible;z-index:9999;
          transition:right 3.6s cubic-bezier(.45,.05,.35,1);animation:tee-sway 3.2s ease-in-out infinite;transform-origin:50% 92%}
        .tee-btn img{width:100%;height:100%;object-fit:contain;object-position:bottom center;display:block;
          filter:drop-shadow(0 14px 14px rgba(0,60,100,.30))}
        .tee-btn.tee-walking{animation:tee-walkbob .7s ease-in-out infinite}
        @keyframes tee-sway{0%,100%{transform:rotate(-1.6deg) translateY(0)}50%{transform:rotate(1.6deg) translateY(-5px)}}
        @keyframes tee-walkbob{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-4px) rotate(1deg)}}
        .tee-bubble{position:absolute;right:164px;bottom:206px;width:max-content;max-width:190px;background:#fff;color:#0b3b5e;
          font-size:13px;font-weight:650;line-height:1.35;padding:9px 12px;border-radius:16px 16px 4px 16px;
          box-shadow:0 10px 28px rgba(0,60,100,.22);animation:tee-pop .45s ease both;pointer-events:none;text-align:left}
        @keyframes tee-pop{0%{transform:scale(.7) translateY(8px);opacity:0}100%{transform:scale(1) translateY(0);opacity:1}}
        @media(max-width:640px){.tee-btn{width:148px;height:188px;bottom:0}.tee-bubble{right:118px;bottom:158px;max-width:158px;font-size:12px}}
        .tee-panel{position:fixed;right:14px;bottom:272px;width:min(372px,calc(100vw - 32px));
          height:min(560px,calc(100vh - 300px));background:#fff;border-radius:22px;z-index:9999;
          box-shadow:0 18px 50px rgba(0,0,0,.28);display:flex;flex-direction:column;overflow:hidden;
          font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
        .tee-head{background:linear-gradient(120deg,#0875ce,#06a7b4 55%,#20bd82);color:#fff;
          padding:12px 16px;display:flex;align-items:center;gap:12px}
        .tee-head img{width:56px;height:68px;object-fit:contain;object-position:bottom center;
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
      `}</style>

      <button className={`tee-btn${jumping ? " tee-jumping" : ""}${walking ? " tee-walking" : ""}`} style={{ right: roam }} onClick={toggle} aria-label="Tee খুলুন">
        {!open && bubble && <span className="tee-bubble" key={bubble}>{bubble}</span>}
        <span style={{ position: "absolute", left: "16%", right: "16%", bottom: 6, height: 18,
          borderRadius: "50%", background: "radial-gradient(ellipse, rgba(0,50,90,.35), transparent 70%)" }} />
        <TeeAlive mode={walking ? "walk" : mode} facing={walking ? facing : 1} />
      </button>

      {open && (
        <section className="tee-panel" aria-label="Tee chat">
          <div className="tee-head">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pose} alt="Tee" />
            <div>
              <b style={{ fontSize: 17 }}>Tee</b>
              <small style={{ display: "block", opacity: 0.92 }}>Tshastho AI · আমি সাহায্য করতে আছি</small>
            </div>
            <button
              onClick={() => setShow3d(true)}
              style={{ marginLeft: "auto", border: "1px solid rgba(255,255,255,.7)", background: "transparent", color: "#fff", borderRadius: 999, padding: "6px 12px", cursor: "pointer" }}
            >
              3D Tee
            </button>
          </div>
          <div className="tee-msgs" ref={boxRef}>
            {msgs.map((m, i) => (
              <div key={i} className={`tee-msg tee-${m.who}`}>
                {m.text}
                {m.route && (
                  <button type="button" className="tee-go" onClick={() => go(m.route!)}>খুলুন →</button>
                )}
              </div>
            ))}
          </div>
          <div className="tee-actions">
            {ACTIONS.map(([label, url, r], idx) => (
              <button
                key={label}
                onClick={() => {
                  add(label, "user");
                  flashMode("pointing", 900);
                  setTimeout(() => flashMode(ACTION_MODES[idx], 4200), 900);
                  add(r);
                  if (url) setTimeout(() => window.open(url, "_blank"), 700);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <form className="tee-input" onSubmit={send}>
            <button type="button" onClick={mic} title="Voice" style={listening ? { background: "#dc2626" } : undefined}>{listening ? "⏹" : "🎤"}</button>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={listening ? "শুনছি… বলুন 🎤" : "বাংলা / Banglish / English-এ লিখুন…"} />
            <button type="submit" title="Send">➤</button>
          </form>
          <div className="tee-note">Tee diagnosis বা prescription দেয় না — চূড়ান্ত সিদ্ধান্ত ডাক্তারের। জরুরি অবস্থায় 999-এ কল করুন।</div>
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
              <b>Tee</b> · Drag kore ghurao, pinch kore zoom koro 🧸
              <div>
                <button
                  onClick={() => setShow3d(false)}
                  style={{ marginTop: 10, border: 0, borderRadius: 999, padding: "9px 20px", background: "#0875ce", color: "#fff", cursor: "pointer" }}
                >
                  Bondho korun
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
  return <TeeWidgetInner />;
}
