'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { BranchForm, EMPTY, card, errMsg, toBody, toForm, type Branch, type Form } from './BranchForm';

export default function HospitalBranchesPage() {
  const { id } = useParams<{ id: string }>();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const canAdd = ['OWNER', 'ADMIN'].includes(role);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/hospitals/${id}/branches`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(errMsg(json, 'Failed to load'));
      } else {
        setBranches(json.branches ?? []);
        setRole(json.role ?? '');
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

  async function send(url: string, method: 'POST' | 'PATCH', body: unknown, done: string) {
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

  async function create(f: Form) {
    if (await send(`/api/hospitals/${id}/branches`, 'POST', toBody(f), 'Branch যোগ হয়েছে।')) setAdding(false);
  }

  async function update(branchId: string, f: Form) {
    if (await send(`/api/hospitals/${id}/branches/${branchId}`, 'PATCH', toBody(f), 'Branch update হয়েছে।')) {
      setEditingId(null);
    }
  }

  async function toggle(b: Branch) {
    const msg = b.isActive
      ? 'Deactivate this branch? এর doctor রা patient page এ দেখাবে না।'
      : 'Activate this branch?';
    if (!window.confirm(msg)) return;
    await send(
      `/api/hospitals/${id}/branches/${b.id}`,
      'PATCH',
      { isActive: !b.isActive },
      b.isActive ? 'Branch deactivate হয়েছে।' : 'Branch active হয়েছে।'
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <Link href="/hospital" className="text-sm text-blue-600">← Dashboard</Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Branches</h1>
      <p className="mt-1 text-sm text-slate-600">আপনার hospital এর সব শাখা এক জায়গায় manage করুন।</p>

      {error && <p className="mt-4 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {ok && <p className="mt-4 rounded-2xl bg-green-50 px-3 py-2 text-sm text-green-800">{ok}</p>}
      {loading && <p className="mt-6 text-sm text-slate-500">Loading…</p>}

      {canAdd && !adding && (
        <button
          onClick={() => {
            setAdding(true);
            setEditingId(null);
          }}
          className="mt-4 rounded-2xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          + Add branch
        </button>
      )}

      {adding && (
        <div className={`${card} mt-4 p-4`}>
          <h2 className="mb-3 text-sm font-semibold text-slate-900">New branch</h2>
          <BranchForm initial={EMPTY} submitLabel="Add branch" busy={busy} onSubmit={create} onCancel={() => setAdding(false)} />
        </div>
      )}

      <div className="mt-4 space-y-3">
        {branches.map((b) => (
          <div key={b.id} className={`${card} p-4`}>
            {editingId === b.id ? (
              <BranchForm
                initial={toForm(b)}
                submitLabel="Save changes"
                busy={busy}
                onSubmit={(f) => update(b.id, f)}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-slate-900">{b.name}</h3>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{b.code}</span>
                  {b.isMain && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700">Main</span>}
                  {b.is24x7 && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700">24/7</span>}
                  {b.hasEmergency && <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-700">Emergency</span>}
                  {!b.isActive && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">Inactive</span>}
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {[b.address, b.area, b.city, b.district].filter(Boolean).join(', ')}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {b.bedCount != null ? `${b.bedCount} beds` : ''}
                  {b.phone ? ` · ${b.phone}` : ''}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      setEditingId(b.id);
                      setAdding(false);
                    }}
                    className="rounded-2xl border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700"
                  >
                    Edit
                  </button>
                  {canAdd && !b.isMain && (
                    <button
                      onClick={() => toggle(b)}
                      className={`rounded-2xl border px-4 py-2 text-sm font-semibold ${b.isActive ? 'border-red-200 text-red-600' : 'border-green-200 text-green-700'}`}
                    >
                      {b.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
