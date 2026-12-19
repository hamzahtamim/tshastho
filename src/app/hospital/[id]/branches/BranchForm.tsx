'use client';

import { useState } from 'react';

export type Branch = {
  id: string;
  name: string;
  code: string;
  address: string;
  area: string | null;
  city: string | null;
  district: string | null;
  phone: string | null;
  emergencyPhone: string | null;
  bedCount: number | null;
  is24x7: boolean;
  hasEmergency: boolean;
  isMain: boolean;
  isActive: boolean;
  openTime: string | null;
  closeTime: string | null;
  latitude: number | null;
  longitude: number | null;
};

export type Form = {
  name: string;
  address: string;
  city: string;
  area: string;
  district: string;
  phone: string;
  emergencyPhone: string;
  bedCount: string;
  openTime: string;
  closeTime: string;
  latitude: string;
  longitude: string;
  is24x7: boolean;
  hasEmergency: boolean;
};

export const EMPTY: Form = {
  name: '', address: '', city: '', area: '', district: '', phone: '', emergencyPhone: '',
  bedCount: '', openTime: '', closeTime: '', latitude: '', longitude: '',
  is24x7: false, hasEmergency: false,
};

export const toForm = (b: Branch): Form => ({
  name: b.name,
  address: b.address,
  city: b.city ?? '',
  area: b.area ?? '',
  district: b.district ?? '',
  phone: b.phone ?? '',
  emergencyPhone: b.emergencyPhone ?? '',
  bedCount: b.bedCount == null ? '' : String(b.bedCount),
  openTime: b.openTime ?? '',
  closeTime: b.closeTime ?? '',
  latitude: b.latitude == null ? '' : String(b.latitude),
  longitude: b.longitude == null ? '' : String(b.longitude),
  is24x7: b.is24x7,
  hasEmergency: b.hasEmergency,
});

const num = (v: string) => (v.trim() === '' ? null : Number(v));

export const toBody = (f: Form) => ({
  name: f.name,
  address: f.address,
  city: f.city,
  area: f.area,
  district: f.district,
  phone: f.phone,
  emergencyPhone: f.emergencyPhone,
  bedCount: num(f.bedCount),
  openTime: f.openTime,
  closeTime: f.closeTime,
  latitude: num(f.latitude),
  longitude: num(f.longitude),
  is24x7: f.is24x7,
  hasEmergency: f.hasEmergency,
});

export const card =
  'rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]';
export const field =
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

export function errMsg(j: unknown, fallback: string): string {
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

export function BranchForm({
  initial,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  initial: Form;
  submitLabel: string;
  busy: boolean;
  onSubmit: (f: Form) => void;
  onCancel: () => void;
}) {
  const [f, setF] = useState<Form>(initial);
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((p) => ({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(f);
      }}
      className="space-y-3"
    >
      <Label text="Branch name *"><input required className={field} value={f.name} onChange={set('name')} maxLength={100} /></Label>
      <Label text="Address (ঠিকানা) *"><input required className={field} value={f.address} onChange={set('address')} maxLength={300} /></Label>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Label text="City *"><input required className={field} value={f.city} onChange={set('city')} maxLength={100} /></Label>
        <Label text="Area"><input className={field} value={f.area} onChange={set('area')} maxLength={100} /></Label>
        <Label text="District"><input className={field} value={f.district} onChange={set('district')} maxLength={100} /></Label>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Label text="Phone"><input type="tel" className={field} value={f.phone} onChange={set('phone')} maxLength={20} /></Label>
        <Label text="Emergency phone"><input type="tel" className={field} value={f.emergencyPhone} onChange={set('emergencyPhone')} maxLength={20} /></Label>
        <Label text="Total beds"><input type="number" min={0} className={field} value={f.bedCount} onChange={set('bedCount')} /></Label>
      </div>
      <div className="flex flex-wrap gap-5 text-sm text-slate-700">
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.is24x7} onChange={set('is24x7')} /> Open 24/7</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.hasEmergency} onChange={set('hasEmergency')} /> Emergency service</label>
      </div>
      {!f.is24x7 && (
        <div className="grid grid-cols-2 gap-3">
          <Label text="Opens"><input type="time" className={field} value={f.openTime} onChange={set('openTime')} /></Label>
          <Label text="Closes"><input type="time" className={field} value={f.closeTime} onChange={set('closeTime')} /></Label>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Label text="Latitude (map)"><input type="number" step="any" className={field} value={f.latitude} onChange={set('latitude')} /></Label>
        <Label text="Longitude (map)"><input type="number" step="any" className={field} value={f.longitude} onChange={set('longitude')} /></Label>
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="flex-1 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">
          {busy ? 'Saving…' : submitLabel}
        </button>
        <button type="button" onClick={onCancel} className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">
          Cancel
        </button>
      </div>
    </form>
  );
}
