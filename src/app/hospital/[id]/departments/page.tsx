'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { DEPARTMENT_PRESETS } from '@/lib/hospital-department-presets';
import { card, errMsg, field } from '../team/TeamShared';

type Branch = { id: string; name: string; city: string | null; isActive: boolean };
type Dept = { id: string; name: string; nameBn: string | null; isActive: boolean };

export default function HospitalDepartmentsPage() {
  const { id } = useParams<{ id: string }>();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState('');
  const [depts, setDepts] = useState<Dept[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [name, setName] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [eName, setEName] = useState('');
  const [eNameBn, setENameBn] = useState('');

  const base = `/api/hospitals/${id}/branches`;

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(base);
        const json = await res.json().catch(() => ({}));
        if (!alive) return;
        if (!res.ok) {
          setError(errMsg(json, 'Failed to load'));
          setLoading(false);
          return;
        }
        const list: Branch[] = json.branches ?? [];
        setBranches(list);
        setBranchId((list.find((b) => b.isActive) ?? list[0])?.id ?? '');
        if (list.length === 0) setLoading(false);
      } catch {
        if (alive) {
          setError('Network error');
          setLoading(false);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [base]);

  const loadDepts = useCallback(async () => {
    if (!branchId) return;
    setLoading(true);
    try {
      const res = await fetch(`${base}/${branchId}/departments`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) setError(errMsg(json, 'Failed to load departments'));
      else setDepts(json.departments ?? []);
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }, [base, branchId]);

  useEffect(() => {
    loadDepts();
  }, [loadDepts]);

  async function call(url: string, method: 'POST' | 'PATCH', body: unknown, done: string) {
    setError('');
    setOk('');
    setBusy(true);
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(errMsg(json, 'Request failed'));
        return false;
      }
      setOk(done);
      await loadDepts();
      return true;
    } catch {
      setError('Network error');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addCustom(e: React.FormEvent) {
    e.preventDefault();
    const added = await call(`${base}/${branchId}/departments`, 'POST', { name, nameBn: nameBn || undefined }, 'Department যোগ হয়েছে।');
    if (added) {
      setName('');
      setNameBn('');
    }
  }

  function addPreset(p: { name: string; nameBn: string }) {
    return call(`${base}/${branchId}/departments`, 'POST', p, `${p.name} যোগ হয়েছে।`);
  }

  function startEdit(d: Dept) {
    setEditId(d.id);
    setEName(d.name);
    setENameBn(d.nameBn ?? '');
  }

  async function saveEdit(d: Dept) {
    const done = await call(`${base}/${branchId}/departments/${d.id}`, 'PATCH', { name: eName, nameBn: eNameBn }, 'Department update হয়েছে।');
    if (done) setEditId(null);
  }

  async function toggle(d: Dept) {
    const msg = d.isActive
      ? 'Deactivate this department? patient page এ আর দেখাবে না।'
      : 'Activate this department?';
    if (!window.confirm(msg)) return;
    await call(`${base}/${branchId}/departments/${d.id}`, 'PATCH', { isActive: !d.isActive }, d.isActive ? 'Department বন্ধ হয়েছে।' : 'Department চালু হয়েছে।');
  }

  const have = new Set(depts.map((d) => d.name.toLowerCase()));
  const presets = DEPARTMENT_PRESETS.filter((p) => !have.has(p.name.toLowerCase()));

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <Link href="/hospital" className="text-sm text-blue-600">← Dashboard</Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Departments</h1>
      <p className="mt-1 text-sm text-slate-600">প্রতিটি শাখার department এখানে ঠিক করুন। এগুলো patient দের hospital page এ দেখাবে।</p>

      {error && <p className="mt-4 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {ok && <p className="mt-4 rounded-2xl bg-green-50 px-3 py-2 text-sm text-green-800">{ok}</p>}

      {branches.length > 0 && (
        <select className={`${field} mt-4`} value={branchId} onChange={(e) => setBranchId(e.target.value)}>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
              {b.city ? ` — ${b.city}` : ''}
              {!b.isActive ? ' (inactive)' : ''}
            </option>
          ))}
        </select>
      )}

      {branchId && (
        <>
          <form onSubmit={addCustom} className={`${card} mt-4 space-y-3 p-4`}>
            <h2 className="text-sm font-semibold text-slate-900">Add a department</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input required minLength={2} maxLength={100} className={field} placeholder="Name (e.g. Cardiology) *" value={name} onChange={(e) => setName(e.target.value)} />
              <input maxLength={100} className={field} placeholder="বাংলা নাম (optional)" value={nameBn} onChange={(e) => setNameBn(e.target.value)} />
            </div>
            <button type="submit" disabled={busy || name.trim().length < 2} className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">
              {busy ? 'Saving…' : 'Add department'}
            </button>
          </form>

          {presets.length > 0 && (
            <div className={`${card} mt-4 p-4`}>
              <h2 className="text-sm font-semibold text-slate-900">Quick add</h2>
              <p className="mt-1 text-xs text-slate-500">চাপ দিলেই যোগ হবে।</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {presets.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    disabled={busy}
                    onClick={() => addPreset(p)}
                    className="rounded-full border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 disabled:opacity-60"
                  >
                    + {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {loading && <p className="mt-6 text-sm text-slate-500">Loading…</p>}
      {!loading && branchId && depts.length === 0 && !error && (
        <p className="mt-6 text-sm text-slate-500">এই শাখায় এখনো কোনো department নেই।</p>
      )}

      <div className="mt-4 space-y-3">
        {depts.map((d) => (
          <div key={d.id} className={`${card} p-4`}>
            {editId === d.id ? (
              <div className="space-y-3">
                <input className={field} value={eName} onChange={(e) => setEName(e.target.value)} maxLength={100} />
                <input className={field} value={eNameBn} onChange={(e) => setENameBn(e.target.value)} maxLength={100} placeholder="বাংলা নাম" />
                <div className="flex gap-2">
                  <button onClick={() => saveEdit(d)} disabled={busy} className="flex-1 rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                    Save
                  </button>
                  <button onClick={() => setEditId(null)} className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-slate-900">{d.name}</h3>
                    {d.nameBn && <p className="truncate text-sm text-slate-500">{d.nameBn}</p>}
                  </div>
                  {!d.isActive && (
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Inactive</span>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => startEdit(d)} className="rounded-2xl border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700">
                    Edit
                  </button>
                  <button
                    onClick={() => toggle(d)}
                    disabled={busy}
                    className={`rounded-2xl border px-4 py-2 text-sm font-semibold ${d.isActive ? 'border-red-200 text-red-600' : 'border-green-200 text-green-700'}`}
                  >
                    {d.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
