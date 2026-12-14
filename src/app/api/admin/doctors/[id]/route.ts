import { requireRole } from '@/lib/auth/guards';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/user';
import { DoctorGender, DoctorVerificationStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';
const OWNER = 'hamzahtamim0@gmail.com';

async function guard() {
  const auth: any = await requireRole(['SUPER_ADMIN']);
  if (auth?.error) return { res: auth.error };
  const u: any = await getCurrentUser();
  if (!u || String(u.email || '').toLowerCase() !== OWNER) {
    return { res: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return {};
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(); if (g.res) return g.res;
  const { id } = await params;
  const doctor = await prisma.doctor.findUnique({
    where: { id },
    include: { user: { select: { id: true, name: true, email: true, phone: true, avatarUrl: true } }, experiences: { orderBy: [{ isCurrent: 'desc' }, { startYear: 'desc' }] } },
  });
  if (!doctor) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ doctor });
}

const STR = ['fullName','degrees','district','specialty','bookingPhone','chamberAddress','bio','languages','hospitalAffiliation','subSpecialties','services','insurances','videoIntroUrl','email','photoUrl'];
const BOOL = ['emergencyAvailable','onlineAvailable','inPersonAvailable'];
const DEC = ['consultationFee','onlineFee','offlineFee'];

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(); if (g.res) return g.res;
  const { id } = await params;
  const b: any = await req.json().catch(() => ({}));
  const exists = await prisma.doctor.findUnique({ where: { id }, select: { id: true, userId: true } });
  if (!exists) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const data: any = {};
  for (const k of STR) if (k in b) {
    const v = String(b[k] ?? '').trim();
    if (k === 'specialty') { if (!v) return NextResponse.json({ error: 'Specialty required' }, { status: 400 }); data[k] = v; }
    else if (k === 'email') {
      const e = v.toLowerCase();
      if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return NextResponse.json({ error: 'Invalid email' }, { status: 400 });
      data[k] = e || null;
    } else data[k] = v || null;
  }
  for (const k of BOOL) if (k in b) data[k] = !!b[k];
  for (const k of DEC) if (k in b) {
    if (b[k] === '' || b[k] === null) { if (k === 'consultationFee') data[k] = 0; else data[k] = null; }
    else { const n = Number(b[k]); if (!isFinite(n) || n < 0) return NextResponse.json({ error: k + ' invalid' }, { status: 400 }); data[k] = n; }
  }
  if ('experience' in b) {
    const n = parseInt(b.experience, 10);
    if (!isFinite(n) || n < 0 || n > 80) return NextResponse.json({ error: 'Experience invalid' }, { status: 400 });
    data.experience = n;
  }
  if ('gender' in b) {
    if (!b.gender) data.gender = null;
    else if ((Object.values(DoctorGender) as string[]).includes(b.gender)) data.gender = b.gender;
    else return NextResponse.json({ error: 'Gender invalid' }, { status: 400 });
  }
  if ('verificationStatus' in b) {
    if ((Object.values(DoctorVerificationStatus) as string[]).includes(b.verificationStatus)) data.verificationStatus = b.verificationStatus;
    else return NextResponse.json({ error: 'Verification status invalid' }, { status: 400 });
  }
  if ('licenseNumber' in b) {
    const lic = String(b.licenseNumber || '').trim().toUpperCase();
    if (lic.length < 3) return NextResponse.json({ error: 'License too short' }, { status: 400 });
    const dup = await prisma.doctor.findFirst({ where: { licenseNumber: lic, NOT: { id } }, select: { id: true } });
    if (dup) return NextResponse.json({ error: 'License already used by another doctor' }, { status: 409 });
    data.licenseNumber = lic;
  }

  let positions: any[] | null = null;
  if (Array.isArray(b.positions)) {
    positions = b.positions.slice(0, 12).map((x: any) => ({
      hospitalName: String(x.hospitalName || '').trim().slice(0, 200),
      designation: String(x.designation || '').trim().slice(0, 200),
      startYear: parseInt(x.startYear, 10) || 0,
      endYear: x.isCurrent ? null : (parseInt(x.endYear, 10) || null),
      isCurrent: !!x.isCurrent,
    })).filter((x: any) => x.hospitalName && x.designation);
  }

  try {
    const doctor = await prisma.$transaction(async (tx) => {
      if (exists.userId) {
        const ud: any = {};
        if ('userName' in b && String(b.userName || '').trim()) ud.name = String(b.userName).trim();
        if ('userPhone' in b) ud.phone = String(b.userPhone || '').trim() || null;
        if ('photoUrl' in b && String(b.photoUrl || '').trim()) ud.avatarUrl = String(b.photoUrl).trim();
        if (Object.keys(ud).length) await tx.user.update({ where: { id: exists.userId }, data: ud });
      }
      const upd = await tx.doctor.update({ where: { id }, data });
      if (positions) {
        await tx.doctorExperience.deleteMany({ where: { doctorId: id } });
        if (positions.length) await tx.doctorExperience.createMany({ data: positions.map((p: any) => ({ ...p, doctorId: id })) });
      }
      return upd;
    });
    return NextResponse.json({ success: true, doctor });
  } catch (e) {
    console.error('[ADMIN_DOCTOR_PATCH]', e);
    return NextResponse.json({ error: 'Failed to save' }, { status: 500 });
  }
}
