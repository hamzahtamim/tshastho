import { NextResponse } from "next/server";

// Tee Phase 2 — Bangla AI chat.
// Set in your environment (never in chat, never in code):
//   TEE_AI_API_KEY   your provider key
//   TEE_AI_MODEL     optional, default gemini-2.5-flash-lite (Gemini free)
//   TEE_AI_BASE_URL  optional, default Gemini OpenAI-compatible endpoint
// Missing/invalid key => safe Bangla fallback, site never breaks.

const ROUTES = {
  doctor: "/doctors",
  medicine: "/medicines",
  diagnostics: "/diagnostics",
  hospital: "/hospitals",
  blood: "/blood-bank/donate",
  telemedicine: "/telemedicine",
  insurance: "/insurance",
  help: "/help",
};

const EMERGENCY = ["buk betha", "বুক ব্যথা", "shash koshto", "শ্বাসকষ্ট", "stroke", "স্ট্রোক",
  "oggan", "অজ্ঞান", "rokto porche", "রক্ত পড়ছে", "accident", "দুর্ঘটনা", "emergency", "জরুরি"];

function fallback(message: string) {
  const low = message.toLowerCase();
  if (EMERGENCY.some((w) => low.includes(w)))
    return { reply: "⚠️ এটি জরুরি হতে পারে। দেরি না করে এখনই 999-এ কল করুন বা নিকটস্থ হাসপাতালে যান।", route: null, mode: "emergency" };
  if (/blood|রক্ত|donor/.test(low))
    return { reply: "রক্তদাতা হতে register করুন। আপনার রক্ত, কারও নতুন জীবন ❤️", route: ROUTES.blood, mode: "blood" };
  if (/oshudh|ওষুধ|medicine|pharmacy/.test(low))
    return { reply: "ওষুধের জন্য pharmacy page-এ যান, নাম লিখে order করুন।", route: ROUTES.medicine, mode: "medicine" };
  if (/test|report|রিপোর্ট|diagnostic/.test(low))
    return { reply: "Test booking আর report-এর জন্য diagnostics page দেখুন। Report বুঝতে চাইলে লেখাটা পাঠান, সহজ বাংলায় বুঝিয়ে দেব। আমি helper, diagnosis ডাক্তারের কাজ।", route: ROUTES.diagnostics, mode: "report" };
  if (/telemedicine|টেলিমেডিসিন|video call|ভিডিও/.test(low))
    return { reply: "ঘরে বসেই ডাক্তারের সাথে video-তে কথা বলতে telemedicine page দেখুন।", route: ROUTES.telemedicine, mode: "doctor" };
  if (/insurance|বীমা/.test(low))
    return { reply: "বীমা সংক্রান্ত তথ্য insurance page-এ পাবেন।", route: ROUTES.insurance, mode: "talk" };
  if (/hospital|হাসপাতাল/.test(low))
    return { reply: "কাছের হাসপাতাল খুঁজতে hospital page দেখুন।", route: ROUTES.hospital, mode: "talk" };
  if (/jor|জ্বর|betha|ব্যথা|doctor|ডাক্তার|matha|পেট|pet/.test(low))
    return { reply: "আপনার লক্ষণ শুনে মনে হচ্ছে একজন medicine specialist দেখালে ভালো হবে। আমি diagnosis দেব না, সেটা ডাক্তারই করবেন। Doctor page থেকে appointment নিন।", route: ROUTES.doctor, mode: "doctor" };
  return { reply: "আমি Tee 💙 Doctor, ওষুধ, test, hospital বা রক্তদান — কোনটা লাগবে বলুন, সাহায্য করছি।", route: null, mode: "talk" };
}

const SYSTEM = `You are Tee, the friendly mascot helper of tshastho.com, a Bangladesh healthcare platform.
Reply in simple Bangla (Bangla script), warm and VERY short: at most 2 short sentences, under 35 words.
You may suggest a specialist TYPE from symptoms, explain reports in simple Bangla, and guide to services.
You must NEVER diagnose a disease, NEVER prescribe medicine or dosage, and always remind when relevant: "আমি helper, diagnosis ডাক্তারের কাজ।"
Emergencies: tell the user to call 999 first immediately. Never promise ambulance booking.
Routes you may suggest: doctor ${ROUTES.doctor}, medicine ${ROUTES.medicine}, diagnostics ${ROUTES.diagnostics}, hospital ${ROUTES.hospital}, blood donor ${ROUTES.blood}, telemedicine ${ROUTES.telemedicine}, insurance ${ROUTES.insurance}, help ${ROUTES.help}.
End with exactly one line: ROUTE: <one of doctor|medicine|diagnostics|hospital|blood|telemedicine|insurance|help|none>`;

export async function POST(req: Request) {
  let message = "";
  try {
    const body = await req.json();
    message = String(body?.message ?? "").slice(0, 2000);
  } catch { /* ignore */ }
  if (!message.trim()) return NextResponse.json(fallback(""));
  if (EMERGENCY.some((w) => message.toLowerCase().includes(w)))
    return NextResponse.json(fallback(message));

  const key = process.env.TEE_AI_API_KEY;
  if (!key) return NextResponse.json({ ...fallback(message), ai: false, reason: "no_key" });

  try {
    const base = process.env.TEE_AI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai";
    // tee-fast: halka model age, 6s er beshi nile porerta, uttor choto.
    const models = process.env.TEE_AI_MODEL
      ? [process.env.TEE_AI_MODEL]
      : ["gemini-flash-lite-latest", "gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-3.5-flash"];
    let res: Response | null = null;
    const tried: string[] = [];
    for (const model of models) {
      try {
        res = await fetch(`${base}/chat/completions`, {
          method: "POST",
          signal: AbortSignal.timeout(6000),
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
          body: JSON.stringify({
            model, temperature: 0.4, max_tokens: 1500,
            ...(model.includes("lite") ? {} : { reasoning_effort: "low" }),
            messages: [{ role: "system", content: SYSTEM }, { role: "user", content: message }],
          }),
        });
      } catch { res = null; tried.push(model + ":err"); continue; }
      tried.push(model + ":" + res.status);
      if (res.ok || ![400, 403, 404, 429, 500, 502, 503, 504].includes(res.status)) break;
    }
    if (!res || !res.ok) return NextResponse.json({ ...fallback(message), ai: false, reason: tried.join(" ") || "network" });
    const data = await res.json();
    let text: string = data?.choices?.[0]?.message?.content ?? "";
    let route: string | null = null;
    const m = text.match(/ROUTE:\s*(doctor|medicine|diagnostics|hospital|blood|telemedicine|insurance|help|none)/i);
    if (m) {
      text = text.replace(m[0], "").trim();
      if (m[1].toLowerCase() !== "none") route = ROUTES[m[1].toLowerCase() as keyof typeof ROUTES];
    }
    if (!text) return NextResponse.json({ ...fallback(message), ai: false, reason: "empty_reply" });
    return NextResponse.json({ reply: text, route, mode: "talk", ai: true });
  } catch {
    return NextResponse.json({ ...fallback(message), ai: false, reason: "network" });
  }
}
