'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

type Branch = { id: string; name: string; city: string | null };
type Row = {
  id: string;
  status: string;
  department: string | null;
  designation: string | null;
  branch: { id: string; name: string };
  doctor: { id: string; specialty: string; consultationFee?: number|string; user: { name: string } | null };
};

const card =
  'rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]';
const field =
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

const BADGE: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  ACTIVE: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
};

function errMsg(j: unknown, fallback: string): string {
  const e = (j as { error?: unknown } | null)?.error;
  if (typeof e === 'string') return e;
  const m = (e as { message?: unknown } | null)?.message;
  return typeof m === 'string' ? m : fallback;
}

export default function HospitalDoctorsPage() {
  const { id } = useParams<{ id: string }>();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [license, setLicense] = useState('');
  const [branchId, setBranchId] = useState('');
  const [department, setDepartment] = useState('');
  const [designation, setDesignation] = useState(''); const [q,setQ]=useState(''); const [statusF,setStatusF]=useState(''); const [depts,setDepts]=useState<string[]>([]);

  const canManage = ['OWNER', 'ADMIN', 'BRANCH_MANAGER'].includes(role);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/hospitals/${id}/doctors`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(errMsg(json, 'Failed to load'));
      } else {
        setBranches(json.branches ?? []);
        setRows(json.doctors ?? []);
        setRole(json.role ?? '');
        setBranchId((b) => b || json.branches?.[0]?.id || ''); setDepts(json.departments ?? []);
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

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setOk('');
    setBusy(true);
    try {
      const res = await fetch(`/api/hospitals/${id}/doctors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          licenseNumber: license,
          branchId,
          department: department || undefined,
          designation: designation || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(errMsg(json, 'Request failed'));
      } else {
        setOk(`${json.doctorName} কে request পাঠানো হয়েছে। Doctor accept করলে তালিকায় ACTIVE হবে।`);
        setLicense('');
        setDepartment('');
        setDesignation('');
        load();
      }
    } catch {
      setError('Network error');
    } finally {
      setBusy(false);
    }
  }

  async function remove(linkId: string) {
    if (!window.confirm('Remove this doctor from the hospital?')) return;
    const res = await fetch(`/api/hospitals/${id}/doctors/${linkId}`, { method: 'DELETE' });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) setError(errMsg(json, 'Remove failed'));
    else load();
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <Link href="/hospital" className="text-sm text-blue-600">← Dashboard</Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Doctors</h1>
      <p className="mt-1 text-sm text-slate-600">
        Doctor এর license number দিয়ে request পাঠান। Doctor accept করলে hospital page এ দেখা যাবে।
      </p>

      {canManage && (
        <form onSubmit={add} className={`${card} mt-5 space-y-3 p-4`}>
          <h2 className="text-sm font-semibold text-slate-900">Add a doctor</h2>
          <input required className={field} placeholder="Doctor license number (BMDC) *" value={license} onChange={(e) => setLicense(e.target.value)} />
          <select required className={field} value={branchId} onChange={(e) => setBranchId(e.target.value)}>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}{b.city ? ` — ${b.city}` : ''}</option>
            ))}
          </select>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select className={field} value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Department"><option value="">Department (optional)</option>{depts.map(d=><option key={d} value={d}>{d}</option>)}</select>
            <input className={field} placeholder="Designation (e.g. Consultant)" value={designation} onChange={(e) => setDesignation(e.target.value)} />
          </div>
          <button type="submit" disabled={busy || !branchId || license.trim().length < 2} className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? 'Sending…' : 'Send request'}
          </button>
        </form>
      )}

      {error && <p className="mt-4 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {ok && <p className="mt-4 rounded-2xl bg-green-50 px-3 py-2 text-sm text-green-800">{ok}</p>}
      {loading && <p className="mt-6 text-sm text-slate-500">Loading…</p>}
      {!loading && rows.length === 0 && !error && (
        <p className="mt-6 text-sm text-slate-500">এখনো কোনো doctor যুক্ত হয়নি।</p>
      )}

      <div className="mt-4 flex gap-2"><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search doctor, specialty, department" className={field}/><select value={statusF} onChange={e=>setStatusF(e.target.value)} className={field} aria-label="Status filter"><option value="">All status</option><option>ACTIVE</option><option>PENDING</option><option>REJECTED</option></select></div>
      <div className="mt-4 space-y-3">
        {rows.filter(r=>(!statusF||r.status===statusF)&&(!q||`${r.doctor.user?.name} ${r.doctor.specialty} ${r.department||""}`.toLowerCase().includes(q.toLowerCase()))).map((r) => (
          <div key={r.id} className={`${card} p-4`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate font-semibold text-slate-900">{r.doctor.user?.name ?? 'Doctor'}</h3>
                <p className="text-sm text-slate-600">{r.designation || r.doctor.specialty}{r.department ? ` · ${r.department}` : ''}</p>
                <p className="text-xs text-slate-500">{r.branch.name}{r.doctor.consultationFee ? ` · Fee ৳${Number(r.doctor.consultationFee).toLocaleString('en-US')}` : ''}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${BADGE[r.status] ?? 'bg-slate-100 text-slate-700'}`}>
                {r.status}
              </span>
            </div>
            {canManage && (
              <button onClick={() => remove(r.id)} className="mt-3 rounded-2xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600">
                Remove
              </button>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
