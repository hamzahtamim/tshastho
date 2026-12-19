'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { HOSPITAL_TYPES, HOSPITAL_TYPE_LABELS } from '@/lib/hospital-constants';

const card =
  'rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]';
const field =
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

type Form = { emergencyPhone:string; facebook:string; addressNote:string; openingHours:string; accreditation:string;
  nameBn: string;
  type: string;
  about: string;
  logo: string;
  website: string;
  phone: string;
  coverImage: string;
  establishedYear: string;
  tourVideoUrl: string;
  gallery: string[];
  faqs: { q: string; a: string }[];
};

function errMsg(j: unknown, fallback: string): string {
  const e = (j as { error?: unknown } | null)?.error;
  if (typeof e === 'string') return e;
  const m = (e as { message?: unknown } | null)?.message;
  return typeof m === 'string' ? m : fallback;
}

function Label({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{text}</span>
      {children}
    </label>
  );
}

export default function HospitalProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [form, setForm] = useState<Form | null>(null);
  const [name, setName] = useState('');
  const [licenseNo, setLicenseNo] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [uploading, setUploading] = useState(false); const [initial,setInitial]=useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/hospitals/${id}`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(errMsg(json, 'Failed to load'));
      } else {
        const h = json.hospital;
        setName(h.name);
        setLicenseNo(h.licenseNo ?? '');
        setStatus(h.status);
        const f={
          nameBn: h.nameBn ?? '',
          type: h.type ?? 'GENERAL',
          about: h.about ?? '',
          logo: h.logo ?? '',
          website: h.website ?? '',
          phone: h.phone ?? '',
          coverImage: h.coverImage ?? '',
          establishedYear: h.establishedYear ? String(h.establishedYear) : '',
          tourVideoUrl: typeof h.metadata?.tourVideoUrl === 'string' ? h.metadata.tourVideoUrl : '',
          gallery: Array.isArray(h.metadata?.gallery) ? h.metadata.gallery.filter((u: unknown) => typeof u === 'string') : [],
          faqs: Array.isArray(h.metadata?.faqs) ? h.metadata.faqs.filter((f: { q?: unknown; a?: unknown }) => typeof f?.q === 'string' && typeof f?.a === 'string') : [],
          emergencyPhone: typeof h.metadata?.emergencyPhone==='string'?h.metadata.emergencyPhone:'', facebook: typeof h.metadata?.facebook==='string'?h.metadata.facebook:'', addressNote: typeof h.metadata?.addressNote==='string'?h.metadata.addressNote:'', openingHours: typeof h.metadata?.openingHours==='string'?h.metadata.openingHours:'', accreditation: typeof h.metadata?.accreditation==='string'?h.metadata.accreditation:'',
        }; setForm(f); setInitial(JSON.stringify(f));
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const dirty = !!form && JSON.stringify(form)!==initial;
  const set = (k: 'emergencyPhone'|'facebook'|'addressNote'|'openingHours'|'accreditation'|'nameBn' | 'type' | 'about' | 'logo' | 'website' | 'phone' | 'coverImage' | 'establishedYear' | 'tourVideoUrl') => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => (f ? { ...f, [k]: e.target.value } : f));

  async function uploadLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const url = await uploadImage(e, 'Logo');
    if (url) setForm((f) => (f ? { ...f, logo: url } : f));
  }
  async function uploadCover(e: React.ChangeEvent<HTMLInputElement>) {
    const url = await uploadImage(e, 'Cover photo');
    if (url) setForm((f) => (f ? { ...f, coverImage: url } : f));
  }
  async function uploadGallery(e: React.ChangeEvent<HTMLInputElement>) {
    const url = await uploadImage(e, 'Gallery photo');
    if (url) setForm((f) => (f && f.gallery.length < 12 ? { ...f, gallery: [...f.gallery, url] } : f));
  }

  async function uploadImage(e: React.ChangeEvent<HTMLInputElement>, label: string): Promise<string | null> {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return null;
    setError('');
    setOk('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('শুধু JPG, PNG বা WebP ছবি দিন।');
      return null;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('ছবি 2MB এর কম হতে হবে।');
      return null;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.url) {
        setError(errMsg(json, 'Upload failed'));
        return null;
      }
      setOk(`${label} upload হয়েছে। এখন "Save profile" চাপুন।`);
      return json.url as string;
    } catch {
      setError('Network error');
      return null;
    } finally {
      setUploading(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setError('');
    setOk('');
    setSaving(true);
    try {
      const res = await fetch(`/api/hospitals/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nameBn: form.nameBn, type: form.type, about: form.about, logo: form.logo, website: form.website, phone: form.phone,
          coverImage: form.coverImage,
          establishedYear: form.establishedYear.trim() === '' ? null : Number(form.establishedYear),
          tourVideoUrl: form.tourVideoUrl,
          gallery: form.gallery, emergencyPhone: form.emergencyPhone, facebook: form.facebook, addressNote: form.addressNote, openingHours: form.openingHours, accreditation: form.accreditation,
          faqs: form.faqs.filter((f) => f.q.trim() && f.a.trim()),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) setError(errMsg(json, 'Save failed'));
      else { setOk('Profile saved.'); setInitial(JSON.stringify(form)); }
    } catch {
      setError('Network error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <Link href="/hospital" className="text-sm text-blue-600">← Dashboard</Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Hospital profile</h1>
      <p className="mt-1 text-sm text-slate-600">
        এই তথ্য patient দের কাছে hospital এর public page এ দেখাবে।
      </p>

      {loading && <p className="mt-6 text-sm text-slate-500">Loading…</p>}
      {error && <p className="mt-4 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {ok && <p className="mt-4 rounded-2xl bg-green-50 px-3 py-2 text-sm text-green-800">{ok}</p>}

      {form && (
        <form onSubmit={save} className={`${card} mt-5 space-y-4 p-5`}>
          <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
            <div className="font-semibold text-slate-900">{name}</div>
            <div className="text-xs text-slate-500">
              License: {licenseNo || '-'} · Status: {status}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              নাম বা license বদলাতে হলে Tshastho support এ যোগাযোগ করুন।
            </div>
          </div>

          <Label text="হাসপাতালের নাম (বাংলা)">
            <input className={field} value={form.nameBn} onChange={set('nameBn')} maxLength={150} />
          </Label>

          <Label text="Type">
            <select className={field} value={form.type} onChange={set('type')}>
              {HOSPITAL_TYPES.map((t) => (
                <option key={t} value={t}>{HOSPITAL_TYPE_LABELS[t]}</option>
              ))}
            </select>
          </Label>

          <Label text="About (hospital সম্পর্কে)">
            <textarea className={field} rows={5} value={form.about} onChange={set('about')} maxLength={3000} />
          </Label>

          <div>
            <span className="mb-1 block text-xs font-medium text-slate-600">Logo</span>
            <div className="flex items-center gap-3">
              {form.logo && /^https?:\/\//i.test(form.logo) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.logo} alt="Logo preview" className="h-16 w-16 rounded-2xl object-cover" />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-2xl font-bold text-blue-600">
                  {name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <label className="cursor-pointer rounded-2xl border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700">
                  {uploading ? 'Uploading…' : 'Upload logo'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={uploadLogo} disabled={uploading} />
                </label>
                {form.logo && (
                  <button
                    type="button"
                    onClick={() => setForm((f) => (f ? { ...f, logo: '' } : f))}
                    className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            <p className="mt-1 text-xs text-slate-500">JPG, PNG বা WebP, সর্বোচ্চ 2MB।</p>
            <input className={field + ' mt-3'} value={form.logo} onChange={set('logo')} maxLength={500} placeholder="অথবা logo link (https://...)" />
          </div>

          <div>
            <span className="mb-1 block text-xs font-medium text-slate-600">Cover photo (page এর উপরের বড় ছবি / list এর card ছবি)</span>
            {form.coverImage && /^https?:\/\//i.test(form.coverImage) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.coverImage} alt="Cover preview" className="mb-2 h-36 w-full rounded-2xl object-cover" />
            )}
            <div className="flex flex-wrap gap-2">
              <label className="cursor-pointer rounded-2xl border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700">
                {uploading ? 'Uploading…' : 'Upload cover'}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={uploadCover} disabled={uploading} />
              </label>
              {form.coverImage && (
                <button type="button" onClick={() => setForm((f) => (f ? { ...f, coverImage: '' } : f))} className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Remove</button>
              )}
            </div>
          </div>

          <div>
            <span className="mb-1 block text-xs font-medium text-slate-600">Photo gallery (সর্বোচ্চ 12 টি)</span>
            <div className="grid grid-cols-3 gap-2">
              {form.gallery.map((u, i) => (
                <div key={u + i} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="" className="h-20 w-full rounded-xl object-cover" />
                  <button type="button" aria-label="Remove photo" onClick={() => setForm((f) => (f ? { ...f, gallery: f.gallery.filter((_, j) => j !== i) } : f))} className="absolute right-1 top-1 h-6 w-6 rounded-full bg-black/60 text-xs font-bold text-white">×</button>
                </div>
              ))}
            </div>
            {form.gallery.length < 12 && (
              <label className="mt-2 inline-block cursor-pointer rounded-2xl border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700">
                {uploading ? 'Uploading…' : '+ Add photo'}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={uploadGallery} disabled={uploading} />
              </label>
            )}
          </div>

          <Label text="Hospital tour video link (YouTube ইত্যাদি, https://...)">
            <input className={field} value={form.tourVideoUrl} onChange={set('tourVideoUrl')} maxLength={500} placeholder="https://" />
          </Label>

          <Label text="Established year (যেমন 1995) — page এ 'N+ Years of Excellence' দেখাবে">
            <input type="number" inputMode="numeric" className={field} value={form.establishedYear} onChange={set('establishedYear')} min={1800} max={new Date().getFullYear()} />
          </Label>

          <div>
            <span className="mb-1 block text-xs font-medium text-slate-600">FAQs (patient দের সাধারণ প্রশ্ন, সর্বোচ্চ 10 টি)</span>
            <div className="space-y-2">
              {form.faqs.map((f, i) => (
                <div key={i} className="rounded-2xl border border-slate-200 p-3 space-y-2">
                  <input className={field} value={f.q} maxLength={200} placeholder="প্রশ্ন" onChange={(e) => setForm((x) => (x ? { ...x, faqs: x.faqs.map((y, j) => (j === i ? { ...y, q: e.target.value } : y)) } : x))} />
                  <textarea className={field} rows={2} value={f.a} maxLength={800} placeholder="উত্তর" onChange={(e) => setForm((x) => (x ? { ...x, faqs: x.faqs.map((y, j) => (j === i ? { ...y, a: e.target.value } : y)) } : x))} />
                  <button type="button" onClick={() => setForm((x) => (x ? { ...x, faqs: x.faqs.filter((_, j) => j !== i) } : x))} className="text-xs font-semibold text-red-600">Remove</button>
                </div>
              ))}
            </div>
            {form.faqs.length < 10 && (
              <button type="button" onClick={() => setForm((x) => (x ? { ...x, faqs: [...x.faqs, { q: '', a: '' }] } : x))} className="mt-2 rounded-2xl border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700">+ Add FAQ</button>
            )}
          </div>

          <div className="rounded-2xl bg-blue-50 px-4 py-3 text-sm text-blue-900">Profile completeness: <b>{Math.round(([form.about,form.phone,form.logo,form.coverImage,form.website,form.emergencyPhone,form.addressNote,form.openingHours].filter(Boolean).length/8)*100)}%</b> — add phone, emergency number, address, hours, about and photos so patients can trust and contact you.</div>
          <Label text="Emergency phone"><input type="tel" className={field} value={form.emergencyPhone} onChange={set('emergencyPhone')} maxLength={20} placeholder="01XXXXXXXXX" /></Label>
          <Label text="Address note"><input className={field} value={form.addressNote} onChange={set('addressNote')} maxLength={300} /></Label>
          <Label text="Opening hours"><input className={field} value={form.openingHours} onChange={set('openingHours')} maxLength={120} placeholder="24/7 or 8am-10pm" /></Label>
          <Label text="Accreditation"><input className={field} value={form.accreditation} onChange={set('accreditation')} maxLength={200} /></Label>
          <Label text="Facebook page (https://...)"><input className={field} value={form.facebook} onChange={set('facebook')} maxLength={500} placeholder="https://" /></Label>
          <Label text="Website (https://...)">
            <input className={field} value={form.website} onChange={set('website')} maxLength={500} placeholder="https://" />
          </Label>

          <Label text="Phone">
            <input type="tel" className={field} value={form.phone} onChange={set('phone')} maxLength={20} />
          </Label>

          <button type="submit" disabled={saving || !dirty} className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">
            {saving ? 'Saving…' : dirty ? 'Save profile' : 'No changes'}
          </button>
          {dirty && <button type="button" onClick={()=>{setForm(JSON.parse(initial));setOk('');}} className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">Cancel changes</button>}
        </form>
      )}
    </main>
  );
}
