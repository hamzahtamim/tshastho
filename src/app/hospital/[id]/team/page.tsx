'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ROLE_LABELS, canManageTargetUi, needsBranchesUi } from '@/lib/hospital-roles';
import { BranchPicker, card, errMsg, field, type Branch, type Invite, type Member } from './TeamShared';
import { OtpDialog, type PendingOtp } from './OtpDialog';

const label = (r: string) => ROLE_LABELS[r] ?? r;

export default function HospitalTeamPage() {
  const { id } = useParams<{ id: string }>();
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [assignable, setAssignable] = useState<string[]>([]);
  const [myRole, setMyRole] = useState('');
  const [myUserId, setMyUserId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [pending, setPending] = useState<PendingOtp | null>(null);

  const [iEmail, setIEmail] = useState('');
  const [iRole, setIRole] = useState('');
  const [iBranches, setIBranches] = useState<string[]>([]);

  const [editId, setEditId] = useState<string | null>(null);
  const [eRole, setERole] = useState('');
  const [eBranches, setEBranches] = useState<string[]>([]);

  const activeOwners = members.filter((m) => m.role === "OWNER" && m.status === "ACTIVE").length;
  const branchName = (bid: string) => branches.find((b) => b.id === bid)?.name ?? 'Unknown';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, iRes] = await Promise.all([
        fetch(`/api/hospitals/${id}/members`),
        fetch(`/api/hospitals/${id}/invites`),
      ]);
      const mJson = await mRes.json().catch(() => ({}));
      if (!mRes.ok) {
        setError(errMsg(mJson, 'Failed to load'));
        return;
      }
      setMembers(mJson.members ?? []);
      setBranches(mJson.branches ?? []);
      setAssignable(mJson.assignable ?? []);
      setMyRole(mJson.myRole ?? '');
      setMyUserId(mJson.myUserId ?? '');
      setIRole((r) => r || (mJson.assignable?.includes('RECEPTIONIST') ? 'RECEPTIONIST' : mJson.assignable?.filter((x:string)=>x!=='OWNER').pop() || ''));
      const iJson = await iRes.json().catch(() => ({}));
      setInvites(iRes.ok ? iJson.invites ?? [] : []);
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function call(url: string, method: 'POST' | 'PATCH' | 'DELETE', body: unknown, done: string) {
    setError('');
    setOk('');
    setBusy(true);
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 428 && json?.otpRequired) {
        const tid =
          (body as { email?: string } | undefined)?.email?.trim().toLowerCase() ?? url.split('/').pop() ?? '';
        setPending({ url, method, body, done, action: String(json.action ?? ''), targetId: tid });
        return false;
      }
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

  async function submitOtp(code: string) {
    if (!pending) return;
    const p = pending;
    const base = p.body && typeof p.body === 'object' ? (p.body as Record<string, unknown>) : {};
    if (await call(p.url, p.method, { ...base, otp: code }, p.done)) {
      setPending(null);
      if (p.action === 'OWNER_INVITE') {
        setIEmail('');
        setIBranches([]);
      }
      if (p.action === 'MEMBER_CHANGE') setEditId(null);
    }
  }

  async function sendInvite(e: React.FormEvent) {
    e.preventDefault();
    if (needsBranchesUi(iRole) && iBranches.length === 0) {
      setError('Pick at least one branch');
      return;
    }
    const sent = await call(
      `/api/hospitals/${id}/invites`,
      'POST',
      { email: iEmail, role: iRole, branchIds: needsBranchesUi(iRole) ? iBranches : undefined },
      `${iEmail} এ invitation email পাঠানো হয়েছে।`
    );
    if (sent) {
      setIEmail('');
      setIBranches([]);
    }
  }

  function startEdit(m: Member) {
    setEditId(m.id);
    setERole(m.role);
    setEBranches(m.branchIds);
  }

  async function saveEdit(m: Member) {
    if (m.role === 'OWNER' && eRole !== 'OWNER') {
      if (!window.confirm('এই Owner এর role কমাতে চান? Owner access চলে যাবে।')) return;
    }
    if (needsBranchesUi(eRole) && eBranches.length === 0) {
      setError('Pick at least one branch');
      return;
    }
    const body: { role?: string; branchIds?: string[] } = {};
    if (eRole !== m.role) body.role = eRole;
    if (needsBranchesUi(eRole)) {
      const same = eBranches.length === m.branchIds.length && eBranches.every((b) => m.branchIds.includes(b));
      if (!same || eRole !== m.role) body.branchIds = eBranches;
    }
    if (body.role === undefined && body.branchIds === undefined) {
      setEditId(null);
      return;
    }
    if (await call(`/api/hospitals/${id}/members/${m.id}`, 'PATCH', body, 'Member update হয়েছে।')) {
      setEditId(null);
    }
  }

  async function toggleStatus(m: Member) {
    const suspend = m.status === 'ACTIVE';
    if (!window.confirm(suspend ? 'Suspend this member? তার access বন্ধ হবে।' : 'Re-activate this member?')) return;
    await call(
      `/api/hospitals/${id}/members/${m.id}`,
      'PATCH',
      { status: suspend ? 'SUSPENDED' : 'ACTIVE' },
      suspend ? 'Member suspend হয়েছে।' : 'Member active হয়েছে।'
    );
  }

  async function removeMember(m: Member) {
    const warn = m.role === 'OWNER' ? 'এই Owner কে সরাতে চান? ' : '';
    if (!window.confirm(`${warn}Remove ${m.user.name} from the hospital?`)) return;
    await call(`/api/hospitals/${id}/members/${m.id}`, 'DELETE', undefined, 'Member সরানো হয়েছে।');
  }

  async function revoke(inv: Invite) {
    if (!window.confirm(`Revoke invite for ${inv.email}?`)) return;
    await call(`/api/hospitals/${id}/invites/${inv.id}`, 'DELETE', undefined, 'Invite বাতিল হয়েছে।');
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <Link href="/hospital" className="text-sm text-blue-600">← Dashboard</Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Team</h1>
      <p className="mt-1 text-sm text-slate-600">Manage owners, admins and staff from here.</p>

      {error && <p className="mt-4 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {ok && <p className="mt-4 rounded-2xl bg-green-50 px-3 py-2 text-sm text-green-800">{ok}</p>}
      {loading && <p className="mt-6 text-sm text-slate-500">Loading…</p>}

      {assignable.length > 0 && (
        <form onSubmit={sendInvite} className={`${card} mt-5 space-y-3 p-4`}>
          <h2 className="text-sm font-semibold text-slate-900">Invite someone</h2>
          <input
            required
            type="email"
            className={field}
            placeholder="Email *"
            value={iEmail}
            onChange={(e) => setIEmail(e.target.value)}
          />
          <select className={field} value={iRole} onChange={(e) => setIRole(e.target.value)}>
            {assignable.map((r) => (
              <option key={r} value={r}>{label(r)}</option>
            ))}
          </select>
          {iRole === "OWNER" && <p className="rounded-2xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">Owner = full access. Only invite a trusted co-owner; a confirmation code will be required.</p>}
          {needsBranchesUi(iRole) && <BranchPicker branches={branches} value={iBranches} onChange={setIBranches} />}
          <button type="submit" disabled={busy || !iEmail.trim() || !iRole || (needsBranchesUi(iRole) && iBranches.length===0)} className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? 'Sending…' : 'Send invitation'}
          </button>
          <p className="text-xs text-slate-500">
            The invite goes by email, works once and expires in 7 days. They must log in with that email.
          </p>
        </form>
      )}

      {invites.length > 0 && (
        <>
          <h2 className="mt-6 text-sm font-semibold text-slate-700">Pending invites ({invites.length})</h2>
          <div className="mt-2 space-y-3">
            {invites.map((inv) => (
              <div key={inv.id} className={`${card} p-4`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{inv.email}</p>
                    <p className="text-xs text-slate-500">
                      {label(inv.role)} · expires {new Date(inv.expiresAt).toLocaleDateString()}
                    </p>
                  </div>
                  {canManageTargetUi(myRole, inv.role) && (
                    <button onClick={() => revoke(inv)} disabled={busy} className="rounded-2xl border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-600">
                      Revoke
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className="mt-6 text-sm font-semibold text-slate-700">Members ({members.length})</h2>
      <div className="mt-2 space-y-3">
        {members.map((m) => {
          const isSelf = m.user.id === myUserId; const lastOwner = m.role === "OWNER" && m.status === "ACTIVE" && activeOwners <= 1; const manageable = canManageTargetUi(myRole, m.role) && !isSelf && !lastOwner;
          const editing = editId === m.id;
          return (
            <div key={m.id} className={`${card} p-4`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-slate-900">
                    {m.user.name}
                    {m.user.id === myUserId ? ' (You)' : ''}
                  </h3>
                  <p className="truncate text-xs text-slate-500">{m.user.email}</p>
                  {needsBranchesUi(m.role) && (
                    <p className="mt-1 text-xs text-slate-500">
                      {m.branchIds.map(branchName).join(', ') || 'No branch'}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{label(m.role)}</span>
                  {m.status !== 'ACTIVE' && (
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">{m.status}</span>
                  )}
                </div>
              </div>

              {(isSelf || lastOwner) && <p className="mt-3 rounded-2xl bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800">{lastOwner ? "Sole active owner — suspend/remove/demote is blocked so the hospital is never locked out. Add another owner first." : "You cannot suspend, remove or demote yourself. Another owner must do it."}</p>}
              {manageable && !editing && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => startEdit(m)} className="rounded-2xl border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700">
                    Edit
                  </button>
                  <button onClick={() => toggleStatus(m)} disabled={busy} className="rounded-2xl border border-amber-200 px-4 py-2 text-sm font-semibold text-amber-700">
                    {m.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                  </button>
                  <button onClick={() => removeMember(m)} disabled={busy} className="rounded-2xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600">
                    Remove
                  </button>
                </div>
              )}

              {editing && (
                <div className="mt-3 space-y-3 rounded-2xl bg-slate-50 p-3">
                  <select className={field} value={eRole} onChange={(e) => setERole(e.target.value)}>
                    {assignable.map((r) => (
                      <option key={r} value={r}>{label(r)}</option>
                    ))}
                  </select>
                  {needsBranchesUi(eRole) && <BranchPicker branches={branches} value={eBranches} onChange={setEBranches} />}
                  <div className="flex gap-2">
                    <button onClick={() => saveEdit(m)} disabled={busy} className="flex-1 rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                      Save
                    </button>
                    <button onClick={() => setEditId(null)} className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {pending && (
        <OtpDialog
          hospitalId={id}
          pending={pending}
          error={error}
          busy={busy}
          onSubmit={submitOtp}
          onCancel={() => setPending(null)}
        />
      )}
    </main>
  );
}
