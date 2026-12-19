import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { getDoctorContext } from '@/lib/auth/doctor-context';

// Chamber Branch Report — prottek chamber alada branch-er moto hisab.
// GET  /api/doctor/chambers/report?from=YYYY-MM-DD&to=YYYY-MM-DD
//      -> per chamber: appointment, patient, online income (net earning),
//         walk-in income, staff cost (payroll), profit. ChamberId chara
//         purono/online gulo "UNASSIGNED" bucket-e alada dekhay — hisab
//         lukano hoy na, total miliye dekhano hoy.
// POST { action:'backfill', assignRestToPrimary?: boolean }
//      -> purono appointment-e schedule theke chamberId bosay;
//         chaile baki in-person gulo primary chamber-e dey.

const n = (v: any) => Number(v || 0);
const round2 = (v: number) => Math.round(v * 100) / 100;

async function doctorOrError() {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN']);
  if (auth.error) return { error: auth.error, doctor: null as any };
  const doctor = await getDoctorContext(auth.user);
  if (!doctor) return { error: errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404), doctor: null as any };
  return { error: null, doctor };
}

export async function GET(req: Request) {
  const { error, doctor } = await doctorOrError();
  if (error) return error;
  const sp = new URL(req.url).searchParams;
  const now = new Date();
  const from = sp.get('from') || `${now.toISOString().slice(0, 7)}-01`;
  const to = sp.get('to') || now.toISOString().slice(0, 10);
  const fromMonth = from.slice(0, 7);
  const toMonth = to.slice(0, 7);
  const db: any = prisma as any;

  // Schema merge na holeo (Appointment.chamberId / HR table nai) report
  // cholbe: chamber list + hisab asbe, setup warning note-e dekhabe.
  let setupWarning: string | null = null;
  const safe = async <T,>(label: string, fn: () => Promise<T>, fallback: T): Promise<T> => {
    try { return await fn(); } catch (e: any) {
      console.error('[CHAMBER_REPORT_' + label + ']', e);
      setupWarning = 'Kichu data ekhono setup hoyni (Appointment.chamberId / HR table). Terminal-e chalao: node doctor-hr-fix2/merge-doctor-hr-schema.mjs && npx prisma generate && npx prisma db push (age backup, data-loss warning ashle STOP).';
      return fallback;
    }
  };
  try {
    const [chambers, appointments, walkIns, earnings, payrolls, assignments] = await Promise.all([
      prisma.doctorChamber.findMany({
        where: { doctorId: doctor.id },
        orderBy: [{ isPrimary: 'desc' }, { name: 'asc' }],
        select: { id: true, name: true, address: true, city: true, isPrimary: true, isActive: true, defaultFee: true },
      }),
      safe('APPOINTMENTS', () => (prisma as any).appointment.findMany({
        where: { doctorId: doctor.id, date: { gte: from, lte: to } },
        select: {
          id: true, chamberId: true, status: true, slotType: true, source: true,
          patientId: true, localPatientId: true, walkInPhone: true,
          consultationFee: true, feeCollected: true, paymentStatus: true,
        },
        take: 20000,
      }), [] as any[]),
      prisma.walkInEarning.findMany({
        where: {
          doctorId: doctor.id, status: 'RECORDED',
          earningDate: { gte: new Date(`${from}T00:00:00+06:00`), lte: new Date(`${to}T23:59:59+06:00`) },
        },
        select: { chamberId: true, amount: true, localPatientId: true },
        take: 20000,
      }),
      safe('EARNINGS', () => prisma.doctorEarning.findMany({
        where: { doctorId: doctor.id, appointment: { date: { gte: from, lte: to } } },
        select: { grossAmount: true, platformFee: true, netAmount: true, status: true, appointment: { select: { chamberId: true } } },
        take: 20000,
      }), [] as any[]),
      // HR schema na thakle report tobuo cholbe, staff cost 0 (model
      // undefined holeo crash na — optional chain + safe wrapper)
      safe('PAYROLL', () => db.doctorHrPayroll
        ? db.doctorHrPayroll.findMany({
            where: { doctorId: doctor.id, month: { gte: fromMonth, lte: toMonth }, status: { not: 'CANCELLED' } },
            select: { chamberId: true, netPayable: true, paidAmount: true, status: true },
          })
        : Promise.resolve([]), [] as any[]),
      prisma.staffChamberAssignment.findMany({
        where: { chamber: { doctorId: doctor.id } },
        select: { chamberId: true, staffId: true },
      }),
    ]);

    type Bucket = any;
    const blank = (id: string, name: string): Bucket => ({
      chamberId: id, name, appointments: 0, completed: 0, cancelled: 0, noShow: 0,
      onlineAppointments: 0, walkInAppointments: 0, patients: new Set<string>(),
      grossFee: 0, collectedFee: 0, onlineGross: 0, platformFee: 0, onlineNet: 0,
      walkInIncome: 0, walkInCount: 0, staffCount: 0, staffCost: 0, staffPaid: 0,
    });
    const buckets = new Map<string, Bucket>();
    for (const c of chambers) buckets.set(c.id, { ...blank(c.id, c.name), isPrimary: c.isPrimary, isActive: c.isActive, address: c.address, city: c.city });
    buckets.set('UNASSIGNED', blank('UNASSIGNED', 'Chamber chara / Online (purono data)'));
    const get = (id?: string | null) => buckets.get(id || 'UNASSIGNED') || buckets.get('UNASSIGNED');

    for (const a of appointments) {
      const b = get(a.chamberId);
      b.appointments++;
      if (a.status === 'COMPLETED') b.completed++;
      if (String(a.status).startsWith('CANCELLED')) b.cancelled++;
      if (a.status === 'NO_SHOW') b.noShow++;
      if (a.slotType === 'ONLINE') b.onlineAppointments++; else b.walkInAppointments++;
      const key = a.patientId || a.localPatientId || a.walkInPhone;
      if (key) b.patients.add(key);
      b.grossFee += n(a.consultationFee);
      b.collectedFee += a.feeCollected != null ? n(a.feeCollected) : (a.paymentStatus === 'PAID' ? n(a.consultationFee) : 0);
    }
    for (const e of earnings) {
      const b = get(e.appointment?.chamberId);
      b.onlineGross += n(e.grossAmount);
      b.platformFee += n(e.platformFee);
      b.onlineNet += n(e.netAmount);
    }
    for (const w of walkIns) {
      const b = get(w.chamberId);
      b.walkInIncome += n(w.amount);
      b.walkInCount++;
      if (w.localPatientId) b.patients.add(w.localPatientId);
    }
    for (const p of payrolls) {
      const b = get(p.chamberId);
      b.staffCost += n(p.netPayable);
      b.staffPaid += n(p.paidAmount);
    }
    const staffPerChamber = new Map<string, Set<string>>();
    for (const a of assignments) {
      if (!staffPerChamber.has(a.chamberId)) staffPerChamber.set(a.chamberId, new Set());
      staffPerChamber.get(a.chamberId)!.add(a.staffId);
    }

    const rows = [...buckets.values()]
      .filter((b) => b.chamberId !== 'UNASSIGNED' || b.appointments > 0 || b.walkInCount > 0 || b.staffCost > 0)
      .map((b) => {
        const totalIncome = round2(b.onlineNet + b.walkInIncome);
        return {
          chamberId: b.chamberId, name: b.name, isPrimary: !!b.isPrimary, isActive: b.isActive !== false,
          address: b.address || null, city: b.city || null,
          appointments: b.appointments, completed: b.completed, cancelled: b.cancelled, noShow: b.noShow,
          onlineAppointments: b.onlineAppointments, walkInAppointments: b.walkInAppointments,
          patients: b.patients.size,
          grossFee: round2(b.grossFee), collectedFee: round2(b.collectedFee),
          onlineGross: round2(b.onlineGross), platformFee: round2(b.platformFee), onlineNet: round2(b.onlineNet),
          walkInIncome: round2(b.walkInIncome), walkInCount: b.walkInCount,
          totalIncome,
          staffCount: staffPerChamber.get(b.chamberId)?.size || 0,
          staffCost: round2(b.staffCost), staffPaid: round2(b.staffPaid),
          staffDue: round2(b.staffCost - b.staffPaid),
          profit: round2(totalIncome - b.staffCost),
        };
      });

    const total = rows.reduce((t: any, r: any) => {
      for (const k of ['appointments','completed','cancelled','patients','grossFee','collectedFee','onlineNet','walkInIncome','totalIncome','staffCost','staffPaid','profit']) {
        t[k] = round2((t[k] || 0) + r[k]);
      }
      return t;
    }, {});

    return NextResponse.json({
      success: true, from, to, chambers: rows, total,
      chamberOptions: chambers.map((c: any) => ({ id: c.id, name: c.name, isPrimary: c.isPrimary, isActive: c.isActive, city: c.city })),
      setupRequired: !!setupWarning, setupWarning,
      note: 'Online income = DoctorEarning net (platform fee bad diye). Walk-in = RECORDED earning. Staff cost = oi masher payroll net payable (HR page theke generate korte hoy). Patient count chamber onujayi unique — ek patient 2 chamber-e gele total-e 2 bar gonona hote pare.',
    });
  } catch (e) {
    console.error('[CHAMBER_REPORT]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Report load hoyni — abar chesta koro. Schema setup baki thakle: node doctor-hr-fix2/merge-doctor-hr-schema.mjs && npx prisma generate && npx prisma db push', 500);
  }
}

export async function POST(req: Request) {
  const { error, doctor } = await doctorOrError();
  if (error) return error;
  const body = await req.json().catch(() => ({}));
  if (body.action !== 'backfill') return errorResponse(ErrorCodes.VALIDATION_ERROR, 'action: backfill', 400);

  try {
    // chamberId column na thakle clear setup message, crash na
    await (prisma as any).appointment.findFirst({ where: { doctorId: doctor.id }, select: { id: true, chamberId: true } });
    // 1) schedule theke chamber (sothik data)
    const schedules = await prisma.doctorSchedule.findMany({
      where: { doctorId: doctor.id, chamberId: { not: null } },
      select: { id: true, chamberId: true },
    });
    let fromSchedule = 0;
    for (const s of schedules) {
      const res = await (prisma as any).appointment.updateMany({
        where: { doctorId: doctor.id, scheduleId: s.id, chamberId: null },
        data: { chamberId: s.chamberId },
      });
      fromSchedule += res.count;
    }
    // 2) chaile baki in-person primary chamber-e (online khali-i thakbe)
    let toPrimary = 0;
    if (body.assignRestToPrimary) {
      const primary = await prisma.doctorChamber.findFirst({
        where: { doctorId: doctor.id, isPrimary: true, isActive: true }, select: { id: true },
      });
      if (primary) {
        const res = await (prisma as any).appointment.updateMany({
          where: { doctorId: doctor.id, chamberId: null, slotType: { not: 'ONLINE' } },
          data: { chamberId: primary.id },
        });
        toPrimary = res.count;
      }
    }
    const remaining = await (prisma as any).appointment.count({
      where: { doctorId: doctor.id, chamberId: null },
    });
    return NextResponse.json({ success: true, fromSchedule, toPrimary, remainingUnassigned: remaining });
  } catch (e) {
    console.error('[CHAMBER_BACKFILL]', e);
    return NextResponse.json({ success: false, setupRequired: true, message: 'Appointment.chamberId ekhono setup hoyni. Age chalao: node doctor-hr-fix2/merge-doctor-hr-schema.mjs && npx prisma generate && npx prisma db push (backup niye), tarpor backfill.' }, { status: 503 });
  }
}
