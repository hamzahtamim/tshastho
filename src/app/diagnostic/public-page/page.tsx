"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { Upload, Trash2, Plus, ExternalLink, Globe, Loader2, MapPin } from "lucide-react";

type Page = { id: string; tagline: string; coverImage: string; establishedYear: number | null; about: string; gallery: { url: string; caption: string }[]; faqs: { q: string; a: string }[]; highlights: string[]; tourVideoUrl: string; mapLat: number | null; mapLng: number | null; international: boolean; certifications: string[]; signers: { id: string; name: string; designation: string | null }[]; teamPhotos: Record<string, string> };

const pill = ui.btnGhost + " inline-flex cursor-pointer items-center gap-1.5 !rounded-full";

export default function PublicPageEditor() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [p, setP] = useState<Page | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [up, setUp] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/public-page", { credentials: "include" }).then((r) => r.json()).then((d) => d.success && setP(d.page)).catch(() => setMsg("Load hoyni"));
  }, [user]);

  async function upload(e: React.ChangeEvent<HTMLInputElement>, then: (url: string) => void) {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) return setMsg("Shudhu JPG, PNG ba WebP");
    if (f.size > 2 * 1024 * 1024) return setMsg("Image must be under 2 MB");
    setUp(true); setMsg("");
    try {
      const fd = new FormData(); fd.append("file", f);
      const r = await fetch("/api/upload", { method: "POST", body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.url) setMsg(j.message || j.error || "Upload hoyni"); else then(j.url);
    } catch { setMsg("Network error"); } finally { setUp(false); }
  }
  async function save() {
    if (!p) return;
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostic/public-page", { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    setMsg(r.ok ? "Saved. View it on the public page." : j.message || "Could not save");
  }

  if (loading || !p) return <div className="p-8 text-sm text-slate-500">{msg || "Loading..."}</div>;
  const set = (k: keyof Page, v: any) => setP((x) => (x ? { ...x, [k]: v } : x));
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHead title="Public page" sub="Rogira /diagnostics e ja dekhe: cover, about, gallery, FAQ." icon={Globe}>
        <Link href={"/diagnostics/" + p.id} target="_blank" className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-black text-[#0a2a78] shadow-lg"><ExternalLink size={14} /> View public page</Link>
      </PageHead>
      {msg && <div className="rounded-2xl bg-blue-50 p-3 text-sm font-semibold text-blue-800">{msg}</div>}

      <div className={CARD + " space-y-3"}>
        <div className="font-black">Cover chhobi</div>
        {p.coverImage ? <img src={p.coverImage} alt="" className="h-40 w-full rounded-2xl object-cover" /> : <div className="flex h-40 items-center justify-center rounded-2xl bg-slate-100 text-sm text-slate-400">Cover nei</div>}
        <div className="flex gap-2">
          <label className={pill}><Upload size={14} />{up ? "Uploading..." : "Upload"}<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={up} onChange={(e) => upload(e, (u) => set("coverImage", u))} /></label>
          {p.coverImage && <button className={ui.btnGhost + " !rounded-full"} onClick={() => set("coverImage", "")}><Trash2 size={14} /></button>}
        </div>
      </div>

      {p.signers.length > 0 && (
        <div className={CARD + " space-y-3"}>
          <div className="font-black">Doctor / pathologist photo</div>
          {p.signers.map((s) => (
            <div key={s.id} className="flex items-center gap-3">
              {p.teamPhotos[s.id] ? <img src={p.teamPhotos[s.id]} alt="" className="h-14 w-14 rounded-full object-cover" /> : <span className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-lg font-black text-slate-400">{s.name.replace(/^(dr\.?|prof\.?)\s*/i, "").charAt(0).toUpperCase()}</span>}
              <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{s.name}</div><div className="truncate text-xs text-slate-500">{s.designation || ""}</div></div>
              <label className={pill}>Photo<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => upload(e, (u) => set("teamPhotos", { ...p.teamPhotos, [s.id]: u }))} /></label>
              {p.teamPhotos[s.id] && <button type="button" className={ui.btnGhost + " !rounded-full"} onClick={() => { const n = { ...p.teamPhotos }; delete n[s.id]; set("teamPhotos", n); }}><Trash2 size={14} /></button>}
            </div>
          ))}
        </div>
      )}

      <div className={CARD + " space-y-4"}>
        <div><label className={ui.label}>Tagline</label><input className={ui.field} maxLength={140} value={p.tagline} onChange={(e) => set("tagline", e.target.value)} placeholder="Advanced Diagnostics. Better Care." /></div>
        <div><label className={ui.label}>Establishment year</label><input className={ui.field} type="number" value={p.establishedYear ?? ""} onChange={(e) => set("establishedYear", e.target.value === "" ? null : Number(e.target.value))} placeholder="2012" /></div>
        <div><label className={ui.label}>About (about the center)</label><textarea className={ui.area} rows={5} maxLength={2000} value={p.about} onChange={(e) => set("about", e.target.value)} /></div>
        <div><label className={ui.label}>Highlight tags (up to 6, comma-separated)</label><input className={ui.field} value={p.highlights.join(", ")} onChange={(e) => set("highlights", e.target.value.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 6))} placeholder="Modern Lab, Fast Report, Expert Pathologists" /></div>
        <div><label className={ui.label}>Certifications / accreditations (up to 6, comma-separated)</label><input className={ui.field} value={p.certifications.join(", ")} onChange={(e) => set("certifications", e.target.value.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 6))} placeholder="ISO 9001:2015, DGHS Approved" /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.international} onChange={(e) => set("international", e.target.checked)} /> International standard / foreign-partnered lab (list e &quot;International&quot; filter e ashbe)</label>
        <div>
          <label className={ui.label}>Map location (for the patient map and &quot;Near Me&quot;)</label>
          <div className="grid grid-cols-2 gap-2">
            <input className={ui.field} inputMode="decimal" placeholder="Latitude (23.7465)" value={p.mapLat ?? ""} onChange={(e) => set("mapLat", e.target.value === "" ? null : Number(e.target.value))} />
            <input className={ui.field} inputMode="decimal" placeholder="Longitude (90.3760)" value={p.mapLng ?? ""} onChange={(e) => set("mapLng", e.target.value === "" ? null : Number(e.target.value))} />
          </div>
          <button type="button" className={ui.btnGhost + " mt-2 inline-flex items-center gap-1.5 !rounded-full"} onClick={() => {
            if (!navigator.geolocation) return;
            navigator.geolocation.getCurrentPosition((pos) => { set("mapLat", Math.round(pos.coords.latitude * 1e6) / 1e6); set("mapLng", Math.round(pos.coords.longitude * 1e6) / 1e6); }, () => setMsg("Location not found; browser permission denied"), { enableHighAccuracy: true, timeout: 10000 });
          }}><MapPin size={14} /> Ekhon ami center e achi, ei location nin</button>
          {p.mapLat != null && p.mapLng != null && <iframe title="Map preview" className="mt-2 h-44 w-full rounded-2xl border-0" src={`https://maps.google.com/maps?q=${p.mapLat},${p.mapLng}&z=16&output=embed`} />}
        </div>
        <div><label className={ui.label}>Tour video link (YouTube etc., optional)</label><input className={ui.field} value={p.tourVideoUrl} onChange={(e) => set("tourVideoUrl", e.target.value)} placeholder="https://..." /></div>
      </div>

      <div className={CARD + " space-y-3"}>
        <div className="flex items-center justify-between"><div className="font-black">Photo gallery ({p.gallery.length}/24)</div>
          <label className={pill}><Plus size={14} />{up ? "Uploading..." : "Chhobi jog"}<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={up || p.gallery.length >= 24} onChange={(e) => upload(e, (u) => set("gallery", [...p.gallery, { url: u, caption: "" }]))} /></label></div>
        <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-3">
          {p.gallery.map((g, i) => (
            <div key={g.url + i} className="space-y-1.5 rounded-2xl border border-slate-100 p-2">
              <img src={g.url} alt="" className="h-24 w-full rounded-xl object-cover" />
              <input className={ui.field + " !h-9 !text-xs"} maxLength={40} placeholder="Caption (Modern Lab)" value={g.caption} onChange={(e) => set("gallery", p.gallery.map((x, k) => (k === i ? { ...x, caption: e.target.value } : x)))} />
              <button className="text-xs text-rose-600" onClick={() => set("gallery", p.gallery.filter((_, k) => k !== i))}>Muchhe felun</button>
            </div>
          ))}
        </div>
      </div>

      <div className={CARD + " space-y-3"}>
        <div className="flex items-center justify-between"><div className="font-black">FAQ</div><button className={ui.btnGhost + " inline-flex items-center gap-1.5 !rounded-full"} onClick={() => set("faqs", [...p.faqs, { q: "", a: "" }])} disabled={p.faqs.length >= 20}><Plus size={14} />Proshno jog</button></div>
        {p.faqs.map((f, i) => (
          <div key={i} className="space-y-2 rounded-2xl border border-slate-100 p-3">
            <input className={ui.field} placeholder="Proshno" maxLength={160} value={f.q} onChange={(e) => set("faqs", p.faqs.map((x, k) => (k === i ? { ...x, q: e.target.value } : x)))} />
            <textarea className={ui.area} rows={2} placeholder="Uttor" maxLength={800} value={f.a} onChange={(e) => set("faqs", p.faqs.map((x, k) => (k === i ? { ...x, a: e.target.value } : x)))} />
            <button className="text-xs text-rose-600" onClick={() => set("faqs", p.faqs.filter((_, k) => k !== i))}>Muchhe felun</button>
          </div>
        ))}
      </div>

      <button className="w-full rounded-full bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] py-3.5 font-black text-white shadow-lg shadow-blue-500/25 disabled:opacity-60" disabled={busy} onClick={save}>{busy ? "Saving..." : "Save"}</button>
    </div>
  );
}
