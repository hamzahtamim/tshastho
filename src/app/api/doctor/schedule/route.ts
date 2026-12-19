import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { z } from 'zod';
import { getDoctorContext } from '@/lib/auth/doctor-context';
import { resolveDoctorFee } from '@/lib/doctor/fee';
import { dhakaDateKey } from '@/lib/doctor/tz';

async function getDoctor(user: any) {
  return await getDoctorContext(user);
}

export const dynamic = 'force-dynamic';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

const schema = z.object({
  schedules: z.array(z.object({
    dayOfWeek: z.enum(['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']),
    startTime: z.string().regex(HHMM, 'Time must be HH:MM (24h)'),
    endTime: z.string().regex(HHMM, 'Time must be HH:MM (24h)'),
    slotDuration: z.coerce.number().int().min(5).max(240).default(30),
    maxPatients: z.coerce.number().int().min(1).max(200).default(10),
    slotType: z.enum(['IN_PERSON', 'ONLINE', 'BOTH']).default('IN_PERSON'),
    chamberAddress: z.string().optional().nullable(),
    chamberId: z.string().optional().nullable(),
    consultationFee: z.preprocess((v) => (v === '' || v === undefined || v === null || Number(v) === 0 ? null : Number(v)), z.number().finite().min(0).max(100000).nullable()),
    bookingMode: z.enum(['SLOT', 'SERIAL']).optional(),
    id: z.string().optional(),
    maxSerials: z.preprocess(
      (v) => (v === '' || v === undefined || v === null ? null : Number(v)),
      z.number().int().min(1).max(500).nullable()
    ),
  })),
});

type Row = z.infer<typeof schema>['schedules'][number] & { bookingMode: 'SLOT' | 'SERIAL' };

function validateSchedules(rows: Row[]): string | null {
  const byDay = new Map<string, Row[]>();
  for (const r of rows) {
    if (toMin(r.endTime) <= toMin(r.startTime)) {
      return `${r.dayOfWeek}: end time must be after start time`;
    }
    if (r.bookingMode === 'SERIAL' && !r.maxSerials) {
      return `${r.dayOfWeek}: maxSerials is required for SERIAL mode`;
    }
    if (r.slotType !== 'ONLINE' && !r.chamberId) {
      // Chamber REQUIRED: shudhu free-text address-e rogi jayga khuje pay na,
      // fee/serial-o chamber-er shathe jora jay na. (Purono address-only row
      // save-er somoy PUT-e legacy hishebe chhar pabe.)
      return `${r.dayOfWeek}: in-person slot-er jonno chamber select korun (rogi kothay ashbe janbe na)`;
    }
    if (r.bookingMode === 'SERIAL' && r.maxSerials && (r.maxSerials * r.slotDuration) > (toMin(r.endTime) - toMin(r.startTime)) * 3) {
      return `${r.dayOfWeek}: maxSerials session-er somoyer tulonay onek beshi — serial ba somoy thik korun`;
    }
    if (r.consultationFee != null && (!Number.isFinite(r.consultationFee) || r.consultationFee < 0 || r.consultationFee > 100000)) {
      return `${r.dayOfWeek}: fee thik nei (0–100000)`;
    }
    if (r.bookingMode !== 'SERIAL' && toMin(r.endTime) - toMin(r.startTime) < r.slotDuration) {
      return `${r.dayOfWeek}: session slot duration-er cheye chhoto — ekta slot-o toiri hobe na`;
    }
    const list = byDay.get(r.dayOfWeek) || [];
    list.push(r);
    byDay.set(r.dayOfWeek, list);
  }
  for (const [day, list] of byDay) {
    // one mode per chamber per day
    const modes = new Map<string, Set<string>>();
    for (const r of list) {
      const k = r.chamberId || 'none';
      if (!modes.has(k)) modes.set(k, new Set());
      modes.get(k)!.add(r.bookingMode);
    }
    for (const s of modes.values()) {
      if (s.size > 1) return `${day}: SERIAL and SLOT cannot be mixed in the same chamber on the same day`;
    }
    // no overlap
    const sorted = [...list].sort((a, b) => toMin(a.startTime) - toMin(b.startTime));
    for (let i = 1; i < sorted.length; i++) {
      if (toMin(sorted[i].startTime) < toMin(sorted[i - 1].endTime)) {
        return `${day}: time ranges overlap (${sorted[i - 1].startTime}-${sorted[i - 1].endTime} and ${sorted[i].startTime}-${sorted[i].endTime})`;
      }
    }
  }
  return null;
}

export async function GET() {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const doctor = await getDoctor(user);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);

  const schedules = await prisma.doctorSchedule.findMany({
    where: { doctorId: doctor.id },
    orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    include: { chamber: true }
  });

  const doctorFees = {
    consultationFee: Number((doctor as any).consultationFee || 0),
    onlineFee: (doctor as any).onlineFee != null ? Number((doctor as any).onlineFee) : null,
    offlineFee: (doctor as any).offlineFee != null ? Number((doctor as any).offlineFee) : null,
    onlineAvailable: (doctor as any).onlineAvailable !== false,
    inPersonAvailable: (doctor as any).inPersonAvailable !== false,
  };
  const withFee = schedules.map((sc: any) => {
    const r = resolveDoctorFee({ doctor: doctorFees, slotType: sc.slotType, scheduleFee: sc.consultationFee, chamberFee: sc.chamber?.defaultFee });
    return { ...sc, effectiveFee: r.fee, feeSource: r.source };
  });
  return NextResponse.json({ success: true, schedules: withFee, doctorFees });
}

export async function PUT(req: Request) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const doctor = await getDoctor(user);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);

  try {
    const body = await req.json();
    const data = schema.parse(body);

    // if client did not send bookingMode, inherit from the existing row (same day + chamber)
    const existing = await prisma.doctorSchedule.findMany({ where: { doctorId: doctor.id } });
      const keyOf = (x: any) => [x.dayOfWeek, x.chamberId || '', x.startTime, x.endTime].join('|');
      const usedIds = new Set<string>();
      const matched: any[] = data.schedules.map((s: any) => {
        let prev: any = s.id ? existing.find((e) => e.id === s.id) : undefined;
        if (!prev) prev = existing.find((e) => !usedIds.has(e.id) && keyOf(e) === keyOf(s));
        if (prev) usedIds.add(prev.id);
        return prev;
      });
      const rows = data.schedules.map((s: any, i: number) => {
        const prev = matched[i];
        const mode = (s.bookingMode || prev?.bookingMode || 'SLOT') as 'SLOT' | 'SERIAL';
        return { ...s, bookingMode: mode, maxSerials: mode === 'SERIAL' ? (s.maxSerials ?? prev?.maxSerials ?? null) : null };
      }) as Row[];

      // Legacy: age theke address-only (chamberId nei) row thakle puro save
      // atkabe na — oi row jemon ache temon thakbe, notun row-te chamber lagbei.
      rows.forEach((r: any, i: number) => {
        if (r.slotType !== 'ONLINE' && !r.chamberId && matched[i] && !matched[i].chamberId && (matched[i].chamberAddress || '').trim()) {
          r.chamberAddress = matched[i].chamberAddress;
          r.__legacyAddressOnly = true;
        }
      });
      const problem = validateSchedules(rows.filter((r: any) => !r.__legacyAddressOnly) as Row[])
        || validateSchedules(rows.map((r: any) => r.__legacyAddressOnly ? { ...r, chamberId: 'legacy' } : r) as Row[]);
      if (problem) return errorResponse(ErrorCodes.VALIDATION_ERROR, problem, 400);

      // Chamber nijer + active hote hobe (onno doctor-er chamberId diye slot na)
      const chamberIds = [...new Set(rows.map((r: any) => r.chamberId).filter(Boolean))];
      if (chamberIds.length) {
        const mine = await prisma.doctorChamber.findMany({
          where: { id: { in: chamberIds as string[] }, doctorId: doctor.id, isActive: true },
          select: { id: true },
        });
        if (mine.length !== chamberIds.length) {
          return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Select kora chamber apnar na ba bondho (inactive). Chamber page theke thik korun.', 400);
        }
      }

      const keepIds = new Set(matched.filter(Boolean).map((m: any) => m.id));
      const removing = existing.filter((e) => !keepIds.has(e.id));
      const serialIds = removing.filter((e: any) => e.bookingMode === 'SERIAL').map((e) => e.id);
      if (serialIds.length) {
        const today = dhakaDateKey(new Date());
        const n = await prisma.appointment.count({
          where: { doctorId: doctor.id, scheduleId: { in: serialIds }, date: { gte: today }, status: { in: ['REQUESTED', 'CONFIRMED', 'PATIENT_CONFIRMED', 'RESCHEDULED'] as any } },
        });
        if (n > 0) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'This serial session has ' + n + ' upcoming booking(s). Cancel or complete them first.', 400);
      }

      await prisma.$transaction(async (tx) => {
        if (removing.length) await tx.doctorSchedule.deleteMany({ where: { id: { in: removing.map((e) => e.id) } } });
        for (let i = 0; i < rows.length; i++) {
          const r: any = rows[i];
          const payload = {
            dayOfWeek: r.dayOfWeek, startTime: r.startTime, endTime: r.endTime,
            slotDuration: r.slotDuration, maxPatients: r.maxPatients, slotType: r.slotType,
            chamberAddress: r.chamberAddress || null, chamberId: r.chamberId || null,
            consultationFee: r.consultationFee, bookingMode: r.bookingMode, maxSerials: r.maxSerials,
            isActive: true,
          };
          if (matched[i]) await tx.doctorSchedule.update({ where: { id: matched[i].id }, data: payload });
          else await tx.doctorSchedule.create({ data: { doctorId: doctor.id, ...payload } });
        }
      });

      const schedules = await prisma.doctorSchedule.findMany({
      where: { doctorId: doctor.id },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      include: { chamber: true }
    });

    return NextResponse.json({ success: true, schedules });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    }
    console.error('[SCHEDULE_UPDATE]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed to update schedule', 500);
  }
}
