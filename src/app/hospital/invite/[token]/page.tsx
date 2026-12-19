'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

type Preview = { hospitalName: string; roleLabel: string; invitedEmail: string; emailMatches: boolean };

const card =
  'rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]';

function errMsg(j: unknown, fallback: string): string {
  const e = (j as { error?: unknown } | null)?.error;
  if (typeof e === 'string') return e;
  const m = (e as { message?: unknown } | null)?.message;
  return typeof m === 'string' ? m : fallback;
}

export default function InviteAcceptPage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`/api/hospital-invites/accept?token=${encodeURIComponent(token)}`);
        const json = await res.json().catch(() => ({}));
        if (!alive) return;
        if (!res.ok) setError(errMsg(json, 'Invite not valid'));
        else setPreview(json);
      } catch {
        if (alive) setError('Network error');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [token]);

  async function accept() {
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/hospital-invites/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) setError(errMsg(json, 'Could not accept'));
      else router.push('/hospital');
    } catch {
      setError('Network error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <div className={`${card} p-6 text-center`}>
        <h1 className="text-xl font-bold text-slate-900">Hospital invitation</h1>

        {loading && <p className="mt-4 text-sm text-slate-500">Loading…</p>}
        {error && <p className="mt-4 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        {preview && (
          <>
            <p className="mt-4 text-sm text-slate-700">
              আপনাকে <b>{preview.hospitalName}</b> এ <b>{preview.roleLabel}</b> হিসেবে যুক্ত হতে আমন্ত্রণ জানানো হয়েছে।
            </p>
            <p className="mt-1 text-xs text-slate-500">Invite পাঠানো হয়েছে: {preview.invitedEmail}</p>

            {preview.emailMatches ? (
              <button
                onClick={accept}
                disabled={busy}
                className="mt-5 w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {busy ? 'Joining...' : 'Accept invitation'}
              </button>
            ) : (
              <p className="mt-5 rounded-2xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
                আপনি এখন যে email দিয়ে login করে আছেন সেটা invite এর email এর সাথে মেলে না। Logout করে {preview.invitedEmail} দিয়ে login করুন (account না থাকলে আগে register করুন), তারপর email এর link টা আবার খুলুন।
              </p>
            )}
          </>
        )}

        <Link href="/hospital" className="mt-5 inline-block text-sm text-blue-600">
          Go to dashboard
        </Link>
      </div>
    </main>
  );
}
