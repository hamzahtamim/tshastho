"use client";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { BadgeCheck, Loader2, Phone, HeartHandshake, Droplet } from "lucide-react";
import BackHeader from "@/components/BackHeader";
import { groupLabel } from "@/lib/bd-locations";
import { useAuth } from "@/hooks/useAuth";
import AuthGateSkeleton from "@/components/blood-bank/AuthGateSkeleton";
import NidUpload from "@/components/blood/NidUpload";
import { badgeFor, nextEligibleDate } from "@/lib/blood-milestones";

const ST: Record<string, string> = {
  OPEN: "bg-amber-100 text-amber-700",
  MATCHED: "bg-blue-100 text-blue-700",
  FULFILLED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-slate-100 text-slate-500",
  EXPIRED: "bg-slate-100 text-slate-500",
};

export default function MyBloodPage() {
  const { user, loading: authLoading } = useAuth();
  const push = usePushNotifications();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState("");
  const [resp, setResp] = useState<Record<string, any[]>>({});
  const [forMe, setForMe] = useState<any[]>([]);
  const [meDone, setMeDone] = useState<Record<string, string>>({});
  const [meErr, setMeErr] = useState("");
  const [thanks, setThanks] = useState(false);
  useEffect(() => {
    const dn = data?.donor;
    if (!dn || !data?.eligible) { setForMe([]); return; }
    const ac = new AbortController();
    const qs = new URLSearchParams({ bloodGroup: dn.bloodGroup });
    if (dn.district) qs.set("district", dn.district);
    fetch(`/api/blood/requests?${qs}`, { signal: ac.signal, cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setForMe((Array.isArray(d?.requests) ? d.requests : []).filter((r: any) => r.bloodGroup === dn.bloodGroup).slice(0, 10)))
      .catch(() => {});
    return () => ac.abort();
  }, [data]);
  async function helpRequest(id: string) {
    setBusy(id);
    setMeErr("");
    try {
      const r = await fetch(`/api/blood/requests/${id}/respond`, { method: "POST" });
      const d = await r.json();
      if (!r.ok) setMeErr(d.error || "Failed");
      else setMeDone((p) => ({ ...p, [id]: [d.hospital, d.contactPhone].filter(Boolean).join(" · ") || "Thank you" }));
    } catch {
      setMeErr("Network error");
    } finally {
      setBusy("");
    }
  }

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/blood/me", { cache: "no-store" });
      if (r.ok) setData(await r.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (user) load();
    else setLoading(false);
  }, [user, authLoading, load]);

  async function patchMe(body: any) {
    setBusy("me");
    setMsg("");
    try {
      const r = await fetch("/api/blood/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await r.json();
      if (!r.ok) setMsg(d.error || "Failed");
      else await load();
    } catch {
      setMsg("Network error");
    } finally {
      setBusy("");
    }
  }

  async function setStatus(id: string, status: string) {
    if (!confirm(status === "FULFILLED" ? "Mark this request as fulfilled?" : "Cancel this request?")) return;
    setBusy(id);
    setMsg("");
    try {
      const r = await fetch(`/api/blood/requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const d = await r.json();
      if (!r.ok) setMsg(d.error || "Failed");
      else { if (status === "FULFILLED") setThanks(true); await load(); }
    } catch {
      setMsg("Network error");
    } finally {
      setBusy("");
    }
  }

  async function toggleResp(id: string) {
    if (open === id) { setOpen(""); return; }
    setOpen(id);
    if (resp[id]) return;
    try {
      const r = await fetch(`/api/blood/requests/${id}/responders`);
      const d = await r.json();
      setResp((p) => ({ ...p, [id]: d.responders || [] }));
    } catch {
      setResp((p) => ({ ...p, [id]: [] }));
    }
  }

  if (authLoading) return <AuthGateSkeleton title="My Blood Profile" />;
  if (!user) return (
    <div className="min-h-screen bg-slate-50">
      <BackHeader title="My Blood Profile" />
      <div className="p-4 flex justify-center">
        <div className="bg-white rounded-3xl p-8 text-center shadow-xl max-w-sm w-full mt-6">
          <Droplet className="mx-auto text-red-600 mb-3" size={40} />
          <p className="text-sm text-slate-500 mb-5">Please log in to see your blood profile.</p>
          <Link href="/login" className="block bg-red-600 text-white font-bold py-3 rounded-xl">Log in</Link>
        </div>
      </div>
    </div>
  );

  const donor = data?.donor;
  const requests: any[] = data?.requests || [];

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <BackHeader title="My Blood Profile" />
      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {msg && <p className="text-sm text-red-600 bg-red-50 rounded-xl p-3">{msg}</p>}

        {push.supported && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-bold text-slate-900 text-sm">Phone alerts</p>
              <p className="text-xs text-slate-500">
                {push.permission === "denied"
                  ? "Notifications are blocked in your browser settings."
                  : "Get notified when someone near you needs your blood group."}
              </p>
            </div>
            <button
              disabled={push.busy || push.permission === "denied"}
              onClick={() => (push.subscribed ? push.disable() : push.enable())}
              className={`shrink-0 px-4 py-2 rounded-xl font-bold text-sm disabled:opacity-60 ${push.subscribed ? "bg-emerald-100 text-emerald-700" : "bg-red-600 text-white"}`}
            >
              {push.busy ? "..." : push.subscribed ? "On" : "Enable"}
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12 text-slate-400"><Loader2 className="animate-spin" /></div>
        ) : (
          <>
            {!donor ? (
              <div className="bg-white rounded-2xl border border-slate-100 p-5 text-center">
                <HeartHandshake className="mx-auto text-red-600 mb-2" size={32} />
                <p className="font-bold text-slate-900">You are not a donor yet</p>
                <Link href="/blood-bank/donate" className="inline-block mt-3 bg-red-600 text-white font-bold px-6 py-2.5 rounded-xl">Become a Donor</Link>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center text-2xl font-extrabold"><bdi dir="ltr">{groupLabel(donor.bloodGroup)}</bdi></div>
                  <div className="flex-1">
                    <p className="font-bold text-slate-900 flex items-center gap-1">
                      Donor {donor.verified && <BadgeCheck size={16} className="text-blue-500" />}
                    </p>
                    <p className="text-sm text-slate-500">{[donor.upazila, donor.district].filter(Boolean).join(", ")}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {donor.lastDonationDate ? `Last donated ${new Date(donor.lastDonationDate).toLocaleDateString()}` : "No donation recorded"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-extrabold text-slate-900">{donor.totalDonations}</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">donations</p>
                  </div>
                </div>

                <div className={`mt-4 text-sm font-semibold rounded-xl px-3 py-2 ${data.eligible ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                  {!donor.verified ? "Pending verification: our team will review your profile. You will appear in the donor list once approved." : data.eligible ? "You are eligible and visible to requesters" : (donor.suspended ? "Your donor profile is paused by an admin. Please contact support." : donor.deferUntil && new Date(donor.deferUntil).getTime() > Date.now() ? `Health screening: you can donate again after ${new Date(donor.deferUntil).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}.` : "Currently not shown in search (paused or donated recently)")}
                </div>

                {!donor.verified && <div className="mt-4"><NidUpload uploaded={!!(donor as any).nidUploadedAt} onDone={load} /></div>}
                {(() => {
                const b = badgeFor(donor.totalDonations || 0);
                const nd = nextEligibleDate(donor.lastDonationDate, donor.gender);
                return (
                  <div className="mt-4 rounded-xl bg-amber-50 border border-amber-100 p-3">
                    <p className="font-bold text-sm text-amber-800">{b.current ? `🏅 ${b.current.label}` : "No badge yet"}</p>
                    <p className="text-xs text-amber-700 mt-0.5">
                      {b.next ? `${b.toNext} more donation${b.toNext > 1 ? "s" : ""} to reach ${b.next.label}` : "You reached the top badge. Thank you!"}
                    </p>
                    {b.current && (
                      <span className="flex flex-wrap gap-x-4"><Link href="/blood-bank/me/certificate" className="inline-block mt-2 text-xs font-bold text-amber-800 underline">View certificate</Link><Link href="/blood-bank/me/card" className="inline-block mt-2 text-xs font-bold text-red-700 underline">My donor card</Link><Link href="/blood-bank/frame" className="inline-block mt-2 text-xs font-bold text-slate-700 underline">Profile frame</Link></span>
                    )}
                    {nd && !data.eligible && nd.getTime() > Date.now() && (
                      <p className="text-xs text-amber-700 mt-1">You can donate again on {nd.toLocaleDateString()}</p>
                    )}
                  </div>
                );
              })()}
              {(() => {
                if (donor.suspended) return null;
                const inv = data.referred || 0;
                const link = typeof window !== "undefined" ? window.location.origin + "/blood-bank/donate?src=invite&ref=" + donor.id : "";
                const text = "Join me as a blood donor on Tshastho and help save lives:";
                return (
                  <div className="mt-4 rounded-xl bg-rose-50 border border-rose-100 p-3">
                    <p className="font-bold text-sm text-rose-800">{inv >= 3 ? "Recruiter badge earned" : "Invite friends to donate"}</p>
                    <p className="text-xs text-rose-700 mt-0.5">{inv} invited{inv < 3 ? ` - invite ${3 - inv} more to earn the Recruiter badge` : ""}</p>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <a href={"https://wa.me/?text=" + encodeURIComponent(text + " " + link)} target="_blank" rel="noopener noreferrer" className="text-center py-2 rounded-lg bg-green-600 text-white text-xs font-bold">WhatsApp</a>
                      <button type="button" onClick={() => { try { navigator.clipboard.writeText(link); setMsg("Invite link copied"); } catch {} }} className="py-2 rounded-lg bg-slate-700 text-white text-xs font-bold">Copy link</button>
                      <Link href="/blood-bank/poster" className="col-span-2 text-center py-2 rounded-lg border border-rose-300 text-rose-700 text-xs font-bold">Print poster (QR)</Link>
                    </div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-2 gap-3 mt-4">
                  <button disabled={busy === "me"} onClick={() => patchMe({ action: "toggle", isAvailable: !donor.isAvailable })}
                    className="py-3 rounded-xl font-bold text-sm bg-slate-100 text-slate-800 disabled:opacity-60">
                    {donor.isAvailable ? "Pause donating" : "Resume donating"}
                  </button>
                  <button disabled={busy === "me"} onClick={() => { if (confirm("Record a donation made today?")) patchMe({ action: "donated" }); }}
                    className="py-3 rounded-xl font-bold text-sm bg-red-600 text-white disabled:opacity-60">
                    I donated today
                  </button>
                </div>
              </div>
            )}

            {!!donor && data?.eligible && forMe.length > 0 && (
              <div className="space-y-2">
                <h2 className="font-extrabold text-slate-900 pt-2">Requests for me</h2>
                {meErr && <p className="text-sm text-red-600 bg-red-50 rounded-xl p-3">{meErr}</p>}
                {forMe.map((r: any) => (
                  <div key={r.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-extrabold"><bdi dir="ltr">{groupLabel(r.bloodGroup)}</bdi></div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-900 truncate">{r.hospital}</p>
                        <p className="text-sm text-slate-500">{[r.upazila, r.district].filter(Boolean).join(", ")} · {r.units} bag{r.units > 1 ? "s" : ""}</p>
                      </div>
                      {typeof r.urgency === "string" && <span className="text-[11px] font-bold px-2 py-1 rounded-full bg-amber-100 text-amber-700">{r.urgency}</span>}
                    </div>
                    {meDone[r.id] ? (
                      <p className="mt-3 text-sm font-semibold text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2">Thank you! {meDone[r.id]}</p>
                    ) : (
                      <button disabled={busy === r.id} onClick={() => helpRequest(r.id)} className="mt-3 w-full py-2.5 rounded-xl font-bold text-sm bg-red-600 text-white disabled:opacity-60">I can donate</button>
                    )}
                  </div>
                ))}
              </div>
            )}
            {thanks && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
                <p className="font-bold text-sm text-emerald-800">Glad you got blood. Thank you for using Tshastho.</p>
                <p className="text-xs text-emerald-700 mt-1">The friends and family who stood by you are often the best new donors. Invite them to join the donor list.</p>
                {(() => {
                  const link = typeof window !== "undefined" ? window.location.origin + "/blood-bank/donate?src=request" + (data?.donor?.id ? "&ref=" + data.donor.id : "") : "";
                  const text = "Our patient got the blood we needed through Tshastho. Please register as a blood donor so others can be helped too:";
                  return (
                    <div className="grid grid-cols-2 gap-2 mt-3">
                      <a href={"https://wa.me/?text=" + encodeURIComponent(text + " " + link)} target="_blank" rel="noopener noreferrer" className="text-center py-2 rounded-lg bg-green-600 text-white text-xs font-bold">Share on WhatsApp</a>
                      <button type="button" onClick={() => { try { navigator.clipboard.writeText(link); setMsg("Link copied"); } catch {} }} className="py-2 rounded-lg bg-slate-700 text-white text-xs font-bold">Copy link</button>
                    </div>
                  );
                })()}
                <button type="button" onClick={() => setThanks(false)} className="text-xs text-emerald-700 underline mt-2">Dismiss</button>
              </div>
            )}
            <h2 className="font-extrabold text-slate-900 pt-2">My blood requests</h2>
            {requests.length === 0 ? (
              <p className="text-sm text-slate-500 bg-white rounded-2xl border border-slate-100 p-5 text-center">No requests yet.</p>
            ) : (
              requests.map((r) => (
                <div key={r.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-extrabold"><bdi dir="ltr">{groupLabel(r.bloodGroup)}</bdi></div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-900 truncate">{r.hospital}</p>
                      <p className="text-sm text-slate-500">{r.district} · {r.units} bag{r.units > 1 ? "s" : ""}</p>
                    </div>
                    <span className={`text-[11px] font-bold px-2 py-1 rounded-full ${ST[r.status] || ""}`}>{r.status}</span>
                  </div>

                  <button onClick={() => toggleResp(r.id)} className="mt-3 w-full text-sm font-bold text-blue-600 py-2 rounded-xl bg-blue-50">
                    {r._count?.responses || 0} donor(s) responded {open === r.id ? "▲" : "▼"}
                  </button>

                  {open === r.id && (
                    <div className="mt-2 space-y-2">
                      {!resp[r.id] ? (
                        <div className="flex justify-center py-3 text-slate-400"><Loader2 className="animate-spin" size={18} /></div>
                      ) : resp[r.id].length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-2">No responses yet.</p>
                      ) : (
                        resp[r.id].map((p, i) => (
                          <div key={i} className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2">
                            <p className="text-sm font-semibold text-slate-800 flex items-center gap-1">
                              {p.name} {p.verified && <BadgeCheck size={14} className="text-blue-500" />}
                            </p>
                            {p.phone ? (
                              <a href={`tel:${p.phone}`} className="text-sm font-bold text-emerald-700 flex items-center gap-1"><Phone size={13} />{p.phone}</a>
                            ) : (
                              <span className="text-xs text-slate-400">Will call you</span>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {(r.status === "OPEN" || r.status === "MATCHED") && (
                    <div className="grid grid-cols-2 gap-3 mt-3">
                      <button disabled={busy === r.id} onClick={() => setStatus(r.id, "FULFILLED")} className="py-2.5 rounded-xl font-bold text-sm bg-emerald-600 text-white disabled:opacity-60">Got blood</button>
                      <button disabled={busy === r.id} onClick={() => setStatus(r.id, "CANCELLED")} className="py-2.5 rounded-xl font-bold text-sm bg-slate-100 text-slate-700 disabled:opacity-60">Cancel</button>
                    </div>
                  )}
                </div>
              ))
            )}
          </>
        )}
        <div className="text-center pt-4 pb-6">
          <Link href="/blood-bank/me/privacy" className="text-xs font-bold text-slate-500 underline">Data and privacy: download or delete my donor data</Link>
        </div>
      </div>
    </div>
  );
}
