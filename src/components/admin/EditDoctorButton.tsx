'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

const F: [string, string, string][] = [
  ['fullName','Full name','text'],['licenseNumber','BMDC / License','text'],['degrees','Degrees','text'],
  ['specialty','Specialty','text'],['subSpecialties','Sub-specialties','text'],['gender','Gender','gender'],
  ['experience','Experience (years)','number'],['district','District','text'],['hospitalAffiliation','Hospital affiliation','text'],
  ['chamberAddress','Chamber address','textarea'],['bookingPhone','Booking phone','text'],['email','Email','text'],
  ['consultationFee','Consultation fee','number'],['onlineFee','Online fee','number'],['offlineFee','Offline fee','number'],
  ['languages','Languages','text'],['services','Services','textarea'],['insurances','Insurances','textarea'],
  ['bio','Bio','textarea'],['videoIntroUrl','Video intro URL','text'],
  ['verificationStatus','Verification status','vstatus'],
  ['onlineAvailable','Online available','bool'],['inPersonAvailable','In-person available','bool'],['emergencyAvailable','Emergency available','bool'],
  ['userName','Account name','text'],['userPhone','Account phone','text'],['photoUrl','Photo','photo'],
];

export default function EditDoctorButton({ doctorId, label = 'Edit' }: { doctorId: string; label?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<any>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function openIt() {
    setOpen(true); setMsg('Loading...');
    const r = await fetch(`/api/admin/doctors/${doctorId}`);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg(j.error || 'Failed to load'); return; }
    const d = j.doctor;
    setF({ ...d, userName: d.user?.name || '', userPhone: d.user?.phone || '', avatarUrl: d.user?.avatarUrl || '' });
    setMsg('');
  }
  async function save() {
    setBusy(true); setMsg('');
    const body: any = {};
    for (const [k] of F) body[k] = f[k] ?? '';
    body.positions = f.experiences || [];
    const r = await fetch(`/api/admin/doctors/${doctorId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setMsg(j.error || 'Save failed'); return; }
    setOpen(false); router.refresh();
  }
  const setPos = (i: number, k: string, v: any) => setF((p: any) => ({ ...p, experiences: (p.experiences || []).map((x: any, j: number) => (j === i ? { ...x, [k]: v } : x)) }));
  async function uploadPhoto(file?: File) {
    if (!file) return;
    setMsg('Uploading photo...');
    try {
      const bmp = await createImageBitmap(file);
      const sc = Math.min(1, 800 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
      c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
      const blob: Blob = await new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('resize failed')), 'image/jpeg', 0.85));
      const fd = new FormData();
      fd.append('file', blob, 'photo.jpg');
      const r = await fetch('/api/upload', { method: 'POST', body: fd });
      const j = await r.json().catch(() => ({}));
      const url = j.url || j.publicUrl || j.fileUrl || j.path;
      if (!r.ok || !url) { setMsg(j.error || 'Upload failed'); return; }
      setF((p: any) => ({ ...p, photoUrl: url })); setMsg('Photo uploaded. Press Save.');
    } catch (e: any) { setMsg(e?.message || 'Upload failed'); }
  }
  const set = (k: string, v: any) => setF((p: any) => ({ ...p, [k]: v }));
  const cls = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm';

  return (
    <>
      <button onClick={openIt} className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-bold">{label}</button>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
          <div className="bg-white w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-bold text-lg">Edit doctor</h3>
              <button onClick={() => setOpen(false)} className="text-2xl leading-none px-2">×</button>
            </div>
            <div className="grid gap-3">
              {F.filter(([k]) => f.userId || !['userName','userPhone'].includes(k)).map(([k, l, t]) => (
                <label key={k} className="block text-xs font-semibold text-slate-600">
                  {l}
                  {t === 'textarea' ? <textarea rows={3} className={cls} value={f[k] ?? ''} onChange={e => set(k, e.target.value)} />
                  : t === 'bool' ? <input type="checkbox" className="ml-2 align-middle" checked={!!f[k]} onChange={e => set(k, e.target.checked)} />
                  : t === 'photo' ? <div className="mt-1 flex items-center gap-3">{f[k] ? <img src={f[k]} alt="" className="w-16 h-16 rounded-xl object-cover border" /> : <div className="w-16 h-16 rounded-xl bg-slate-100" />}<input type="file" accept="image/*" onChange={e => uploadPhoto(e.target.files?.[0])} className="text-xs" /></div>
                  : t === 'gender' ? <select className={cls} value={f[k] ?? ''} onChange={e => set(k, e.target.value)}><option value="">—</option><option value="MALE">MALE</option><option value="FEMALE">FEMALE</option><option value="OTHER">OTHER</option></select>
                  : t === 'vstatus' ? <select className={cls} value={f[k] ?? 'PENDING'} onChange={e => set(k, e.target.value)}><option value="PENDING">PENDING</option><option value="UNDER_REVIEW">UNDER_REVIEW</option><option value="VERIFIED">VERIFIED</option><option value="REJECTED">REJECTED</option></select>
                  : <input type={t === 'number' ? 'number' : 'text'} className={cls} value={f[k] ?? ''} onChange={e => set(k, e.target.value)} />}
                </label>
              ))}
            </div>
            <div className="mt-4">
              <div className="text-xs font-semibold text-slate-600 mb-1">Positions (hospital + designation)</div>
              {(f.experiences || []).map((x: any, i: number) => (
                <div key={i} className="border border-slate-200 rounded-lg p-2 mb-2 grid gap-2">
                  <input className={cls} placeholder="Hospital / institution" value={x.hospitalName || ''} onChange={e => setPos(i, 'hospitalName', e.target.value)} />
                  <input className={cls} placeholder="Designation (e.g. Professor, Consultant)" value={x.designation || ''} onChange={e => setPos(i, 'designation', e.target.value)} />
                  <div className="flex gap-2 items-center">
                    <input type="number" className={cls} placeholder="Start year" value={x.startYear || ''} onChange={e => setPos(i, 'startYear', e.target.value)} />
                    <label className="text-xs flex items-center gap-1 whitespace-nowrap"><input type="checkbox" checked={!!x.isCurrent} onChange={e => setPos(i, 'isCurrent', e.target.checked)} /> Current</label>
                    <button type="button" onClick={() => setF((p: any) => ({ ...p, experiences: (p.experiences || []).filter((_: any, j: number) => j !== i) }))} className="px-2 text-red-600 text-lg">×</button>
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => setF((p: any) => ({ ...p, experiences: [...(p.experiences || []), { hospitalName: '', designation: '', isCurrent: true }] }))} className="text-sm text-blue-600 font-semibold">+ Add position</button>
            </div>
            {msg && <p className="text-sm text-red-600 mt-3">{msg}</p>}
            <div className="flex gap-2 mt-4">
              <button disabled={busy} onClick={save} className="flex-1 bg-blue-600 text-white rounded-xl py-2.5 font-bold disabled:opacity-50">{busy ? 'Saving...' : 'Save'}</button>
              <button onClick={() => setOpen(false)} className="px-4 rounded-xl border">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
