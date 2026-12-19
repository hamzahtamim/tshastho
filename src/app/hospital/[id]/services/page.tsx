'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { SERVICE_CATEGORIES, SERVICE_PRESETS } from '@/lib/hospital-service-presets';
import { card, errMsg, field } from '../team/TeamShared';

type Branch = { id: string; name: string; city: string | null; isActive: boolean };
type Svc = {
  id: string;
  category: string;
  name: string;
  nameBn: string | null;
  description: string | null;
  isActive: boolean;
};

export default function HospitalServicesPage() {
  const { id } = useParams<{ id: string }>();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState('');
  const [items, setItems] = useState<Svc[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [category, setCategory] = useState<string>(SERVICE_CATEGORIES[0].value);
  const [name, setName] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [desc, setDesc] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [eName, setEName] = useState('');
  const [eNameBn, setENameBn] = useState('');
  const [eDesc, setEDesc] = useState('');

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

  const load = useCallback(async () => {
    if (!branchId) return;
    setLoading(true);
    try {
      const res = await fetch(`${base}/${branchId}/services`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) setError(errMsg(json, 'Failed to load services'));
      else setItems(json.services ?? []);
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }, [base, branchId]);

  useEffect(() => {
    load();
  }, [load]);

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
      await load();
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
    const added = await call(
      `${base}/${branchId}/services`,
      'POST',
      { category, name, nameBn: nameBn || undefined, description: desc || undefined },
      'Service যোগ হয়েছে।'
    );
    if (added) {
      setName('');
      setNameBn('');
      setDesc('');
    }
  }

  function addPreset(p: { category: string; name: string; nameBn: string }) {
    if (!window.confirm(`Add ${p.name}?`)) return;
    return call(`${base}/${branchId}/services`, 'POST', p, `${p.name} যোগ হয়েছে।`);
  }

  function startEdit(s: Svc) {
    setEditId(s.id);
    setEName(s.name);
    setENameBn(s.nameBn ?? '');
    setEDesc(s.description ?? '');
  }

  async function saveEdit(s: Svc) {
    const done = await call(
      `${base}/${branchId}/services/${s.id}`,
      'PATCH',
      { name: eName, nameBn: eNameBn, description: eDesc },
      'Service update হয়েছে।'
    );
    if (done) setEditId(null);
  }

  async function toggle(s: Svc) {
    const msg = s.isActive
      ? 'Deactivate this service? patient page এ আর দেখাবে না।'
      : 'Activate this service?';
    if (!window.confirm(msg)) return;
    await call(
      `${base}/${branchId}/services/${s.id}`,
      'PATCH',
      { isActive: !s.isActive },
      s.isActive ? 'Service বন্ধ হয়েছে।' : 'Service চালু হয়েছে।'
    );
  }

  const have = new Set(items.map((s) => s.name.toLowerCase()));
  const groups = SERVICE_CATEGORIES.map((c) => ({
    ...c,
    items: items.filter((s) => s.category === c.value),
    presets: SERVICE_PRESETS.filter((p) => p.category === c.value && !have.has(p.name.toLowerCase())),
  }));

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <Link href="/hospital" className="text-sm text-blue-600">← Dashboard</Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Services</h1>
      <p className="mt-1 text-sm text-slate-600">
        প্রতিটি শাখায় কী কী সেবা আছে (ICU, Ambulance, Lab ইত্যাদি) এখানে ঠিক করুন। Patient রা এগুলো দেখে hospital বেছে নেবে।
      </p>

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
        <form onSubmit={addCustom} className={`${card} mt-4 space-y-3 p-4`}>
          <h2 className="text-sm font-semibold text-slate-900">Add a service</h2>
          <select className={field} value={category} onChange={(e) => setCategory(e.target.value)}>
            {SERVICE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label} — {c.labelBn}</option>
            ))}
          </select>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input required minLength={2} maxLength={100} className={field} placeholder="Name *" value={name} onChange={(e) => setName(e.target.value)} />
            <input maxLength={100} className={field} placeholder="বাংলা নাম (optional)" value={nameBn} onChange={(e) => setNameBn(e.target.value)} />
          </div>
          <input maxLength={300} className={field} placeholder="Short note (optional)" value={desc} onChange={(e) => setDesc(e.target.value)} />
          <button type="submit" disabled={busy || name.trim().length < 2} className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? 'Saving…' : 'Add service'}
          </button>
        </form>
      )}

      {loading && <p className="mt-6 text-sm text-slate-500">Loading…</p>}

      {branchId &&
        groups.map((g) => (
          <section key={g.value} className="mt-6">
            <h2 className="text-sm font-semibold text-slate-700">
              {g.label} · {g.labelBn}
            </h2>

            {g.presets.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {g.presets.map((p) => (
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
            )}

            <div className="mt-3 space-y-3">
              {g.items.map((s) => (
                <div key={s.id} className={`${card} p-4`}>
                  {editId === s.id ? (
                    <div className="space-y-3">
                      <input className={field} value={eName} onChange={(e) => setEName(e.target.value)} maxLength={100} />
                      <input className={field} value={eNameBn} onChange={(e) => setENameBn(e.target.value)} maxLength={100} placeholder="বাংলা নাম" />
                      <input className={field} value={eDesc} onChange={(e) => setEDesc(e.target.value)} maxLength={300} placeholder="Short note" />
                      <div className="flex gap-2">
                        <button onClick={() => saveEdit(s)} disabled={busy} className="flex-1 rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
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
                          <h3 className="truncate font-semibold text-slate-900">{s.name}</h3>
                          {s.nameBn && <p className="truncate text-sm text-slate-500">{s.nameBn}</p>}
                          {s.description && <p className="mt-1 text-xs text-slate-500">{s.description}</p>}
                        </div>
                        {!s.isActive && (
                          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Inactive</span>
                        )}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button onClick={() => startEdit(s)} className="rounded-2xl border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700">
                          Edit
                        </button>
                        <button
                          onClick={() => toggle(s)}
                          disabled={busy}
                          className={`rounded-2xl border px-4 py-2 text-sm font-semibold ${s.isActive ? 'border-red-200 text-red-600' : 'border-green-200 text-green-700'}`}
                        >
                          {s.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
    </main>
  );
}
