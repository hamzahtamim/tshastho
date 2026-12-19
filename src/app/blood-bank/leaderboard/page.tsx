"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/i18n/LanguageProvider";
import { tr6, bidi6 } from "@/lib/i18n6";

type Row = { name: string; count: number };

export default function LeaderboardPage() {
  const { locale } = useLanguage() as any;
  const t = (b: string, e: string) => tr6(locale, b, e);
  const [data, setData] = useState<{ teams: Row[]; monthTeams?: Row[]; monthLabel?: string; districts: Row[]; minTeam: number } | null>(null);
  const [err, setErr] = useState("");
  const [team, setTeam] = useState("");
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 10000);
    fetch("/api/blood/leaderboard", { signal: ctl.signal })
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => (ok ? setData(j) : setErr(j.error || "failed")))
      .catch((e) => { if (e?.name !== "AbortError") setErr("network"); })
      .finally(() => clearTimeout(timer));
    return () => { clearTimeout(timer); ctl.abort(); };
  }, []);

  const name = team.trim().slice(0, 40);
  const link = origin ? origin + "/blood-bank/donate?src=club" + (name ? "&team=" + encodeURIComponent(name) : "") : "";
  const text = t("আমাদের টিমে রক্তদাতা হিসেবে যোগ দিন", "Join our team as a blood donor on Tshastho:") + (name ? " " + name : "");

  const List = ({ rows }: { rows: Row[] }) => (
    <div className="space-y-2">
      {rows.map((r, i) => (
        <div key={r.name} className="flex items-center justify-between rounded-xl bg-white border border-slate-200 px-4 py-3">
          <span className="font-bold text-slate-800">
            <span className="text-red-600 me-2"><bdi dir="ltr">{i + 1}</bdi></span>
            <bdi>{r.name}</bdi>
          </span>
          <span className="text-sm font-bold text-red-600">{bidi6(r.count)} {t("জন দাতা", r.count === 1 ? "donor" : "donors")}</span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 p-4 pb-24">
      <div className="max-w-xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t("দাতাদের লিডারবোর্ড", "Donor leaderboard")}</h1>
          <p className="text-sm text-slate-500 mt-1">{t("সবচেয়ে বেশি নিবন্ধিত দাতা থাকা টিম ও জেলাগুলো।", "The teams and districts with the most registered donors.")}</p>
        </div>

        {err && !data && <p className="text-sm text-red-600">{t("লোড করা যায়নি। আবার চেষ্টা করুন।", "Failed to load. Please try again.")}</p>}
        {!data && !err && <p className="text-sm text-slate-500">{t("লোড হচ্ছে…", "Loading...")}</p>}

        {data && (
          <>
            <section>
              <h2 className="font-bold text-slate-900 mb-1">{t("টিম চ্যালেঞ্জ", "Team challenge")}: <bdi>{data.monthLabel || t("এই মাস", "This month")}</bdi></h2>
              <p className="text-xs text-slate-500 mb-2">{t("এই মাসে প্রতিটি টিমের মাধ্যমে যোগ দেওয়া নতুন দাতারা।", "New donors who joined through each team this month.")}</p>
              {(data.monthTeams || []).length === 0 ? (
                <p className="text-sm text-slate-500">{t("এই মাসে এখনো কোনো টিমে ২ বা তার বেশি নতুন দাতা নেই। চ্যালেঞ্জে এগিয়ে যেতে আপনার টিমের লিংক শেয়ার করুন!", "No team has 2 or more new donors this month yet. Share your team link to lead the challenge!")}</p>
              ) : (
                <List rows={data.monthTeams || []} />
              )}
            </section>
            <section>
              <h2 className="font-bold text-slate-900 mb-2">{t("সেরা টিম", "Top teams")}</h2>
              {data.teams.length === 0 ? (
                <p className="text-sm text-slate-500">
                  {t("এখনো কোনো টিমে {n} জন দাতা নেই। প্রথম হোন: নিবন্ধনের সময় আপনার ক্লাব বা বিভাগের নাম যোগ করুন।", "No team has {n} donors yet. Be the first: add your club or department name when you register.").replace("{n}", bidi6(data.minTeam))}
                </p>
              ) : (
                <List rows={data.teams} />
              )}
            </section>
            <section>
              <h2 className="font-bold text-slate-900 mb-2">{t("সেরা জেলা", "Top districts")}</h2>
              {data.districts.length === 0 ? <p className="text-sm text-slate-500">{t("এখনো কোনো দাতা নেই।", "No donors yet.")}</p> : <List rows={data.districts} />}
            </section>
          </>
        )}

        <section className="rounded-2xl bg-rose-50 border border-rose-100 p-4">
          <h2 className="font-bold text-rose-800">{t("আপনার টিমের জন্য লিংক বানান", "Make a link for your team")}</h2>
          <p className="text-xs text-rose-700 mt-1">{t("ক্লাব, বিভাগ বা গ্রুপ অ্যাডমিন? আপনার টিমের নাম লিখে লিংকটি শেয়ার করুন। এই লিংকে যারা যোগ দেবেন, তারা আপনার টিমে যোগ হবেন।", "Club, department or group admin? Type your team name and share the link. Everyone who joins through it is added to your team.")}</p>
          <input
            className="mt-3 w-full rounded-xl border border-rose-200 bg-white px-3 py-2.5 text-sm"
            placeholder={t("টিমের নাম (সর্বোচ্চ ৪০ অক্ষর)", "Team name (max 40 characters)")}
            maxLength={40}
            value={team}
            onChange={(e) => setTeam(e.target.value)}
          />
          {link && <p className="text-xs text-slate-500 mt-2 break-all" dir="ltr">{link}</p>}
          <div className="grid grid-cols-2 gap-2 mt-3">
            <a
              href={"https://wa.me/?text=" + encodeURIComponent(text + " " + link)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-center py-2 rounded-lg bg-green-600 text-white text-xs font-bold"
            >
              {t("WhatsApp-এ শেয়ার করুন", "Share on WhatsApp")}
            </a>
            <button
              type="button"
              onClick={() => {
                try {
                  navigator.clipboard.writeText(link);
                  setCopied(true);
                } catch {}
              }}
              className="py-2 rounded-lg bg-slate-700 text-white text-xs font-bold"
            >
              {copied ? t("লিংক কপি হয়েছে", "Link copied") : t("লিংক কপি করুন", "Copy link")}
            </button>
          </div>
        </section>

        <Link href="/blood-bank/donate" className="block text-center py-3 rounded-xl bg-red-600 text-white font-bold text-sm">
          {t("দাতা হোন", "Become a donor")}
        </Link>
      </div>
    </div>
  );
}
