import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { getDoctorContext } from '@/lib/auth/doctor-context';
import { z } from 'zod';
import { reportVisitInfo } from '@/lib/doctor/report-visit';

const bodySchema = z.object({
  scheduleId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  source: z.enum(['PHONE', 'WALK_IN', 'AGENT']).default('WALK_IN'),
  localPatientId: z.string().optional(),
  name: z.string().optional(),
  phone: z.string().optional(),
  fee: z.coerce.number().min(0).optional(),
  collectNow: z.boolean().optional(),
  reportVisit: z.boolean().optional(),
});

async function ctx() {
  const auth = await requireRole(['DOCTOR', 'DOCTOR_STAFF']);
  if (auth.error) return { err: auth.error };
  const user = auth.user!;
  const doctor = await getDoctorContext(user);
  if (!doctor) return { err: errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404) };
  if (user.role === 'DOCTOR_STAFF') {
    const staff = await prisma.doctorStaff.findUnique({ where: { userId: user.id } });
    const perms: any = (staff && staff.permissions) || {};
    if (!staff || staff.status !== 'ACTIVE' || perms.canBookAppointments === false) {
      return { err: errorResponse(ErrorCodes.FORBIDDEN, 'No permission to manage reception', 403) };
    }
  }
  return { user, doctor };
}

export async function GET(req: Request) {
  const c = await ctx();
  if (c.err) return c.err;
  const date = new URL(req.url).searchParams.get('date') || new Date().toISOString().split('T')[0];
  const rows = await prisma.appointment.findMany({
    where: { doctorId: c.doctor!.id, date, scheduleId: { not: null } },
    orderBy: [{ scheduleId: 'asc' }, { serialNo: 'asc' }],
    include: { localPatient: { select: { id: true, name: true, phone: true } }, patient: { select: { id: true, name: true, phone: true } } },
  });
  const serials = rows.map((r: any) => ({
    id: r.id, serialNo: r.serialNo, scheduleId: r.scheduleId, time: r.time, status: r.status, source: r.source,
    name: r.localPatient?.name || r.patient?.name || r.walkInName || 'Patient',
    phone: r.localPatient?.phone || r.patient?.phone || r.walkInPhone || '',
    arrivedAt: r.arrivedAt, fee: Number(r.consultationFee || 0),
    feeCollected: r.feeCollected != null ? Number(r.feeCollected) : null,
    paymentStatus: r.paymentStatus, localPatientId: r.localPatientId, isReportVisit: !!r.isReportVisit,
  }));
  const schedules = await prisma.doctorSchedule.findMany({
    where: { doctorId: c.doctor!.id, isActive: true, bookingMode: 'SERIAL' },
    select: { id: true, dayOfWeek: true, startTime: true, endTime: true, slotDuration: true, maxSerials: true, consultationFee: true, chamber: { select: { name: true } } },
  });
  const days = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];
  const dow = days[new Date(date + 'T00:00:00').getDay()];
  return NextResponse.json({ success: true, date, serials, schedules: schedules.filter((s) => s.dayOfWeek === dow).map((s) => ({ ...s, consultationFee: Number(s.consultationFee || 0) })) });
}

export async function POST(req: Request) {
  const c = await ctx();
  if (c.err) return c.err;
  const { user, doctor } = c as any;
  try {
    const data = bodySchema.parse(await req.json());
    const sched = await prisma.doctorSchedule.findUnique({ where: { id: data.scheduleId } });
    if (!sched || sched.doctorId !== doctor.id || sched.bookingMode !== 'SERIAL') {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'This session is not in serial mode', 400);
    }
    let name = data.name?.trim() || '';
    let phone = data.phone?.trim() || '';
    if (data.localPatientId) {
      const lp = await prisma.localPatient.findUnique({ where: { id: data.localPatientId } });
      if (!lp || lp.doctorId !== doctor.id) return errorResponse(ErrorCodes.FORBIDDEN, 'Patient not in your list', 403);
      name = lp.name; phone = lp.phone || '';
    }
    if (!name) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Patient name is required', 400);

    const cap = Number(sched.maxSerials) || 9999;
    const sm = sched.startTime.split(':').map(Number);
    const dur = Number(sched.slotDuration) || 10;
    let isReportVisit = false;
    if (data.reportVisit) {
      if (!data.localPatientId) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Report visit needs an existing patient', 400);
      const rv = await reportVisitInfo(doctor.id, data.localPatientId);
      if (!rv.eligible) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'No recent prescription with tests for this patient', 400);
      isReportVisit = true;
    }
    const fee = isReportVisit ? 0 : (data.fee != null ? data.fee : Number(sched.consultationFee || 0));

    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const appt = await prisma.$transaction(async (tx) => {
          const agg = await tx.appointment.aggregate({
            where: { doctorId: doctor.id, date: data.date, scheduleId: sched.id },
            _max: { serialNo: true },
          });
          const serialNo = (agg._max.serialNo || 0) + 1;
          if (serialNo > cap) throw new Error('FULL');
          const mins = sm[0] * 60 + sm[1] + (serialNo - 1) * dur;
          const time = String(Math.floor(mins / 60) % 24).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
          return tx.appointment.create({
            data: {
              doctorId: doctor.id, patientId: null, date: data.date, time, serialNo, scheduleId: sched.id,
              chamberId: (sched as any).chamberId || null,
              source: data.source, status: 'CONFIRMED', slotType: 'IN_PERSON',
              consultationFee: fee, paymentStatus: isReportVisit ? 'PAID' : (data.collectNow ? 'PAID' : 'UNPAID'),
              localPatientId: data.localPatientId || null,
              walkInName: data.localPatientId ? null : name, walkInPhone: data.localPatientId ? null : (phone || null),
              feeCollected: isReportVisit ? null : (data.collectNow ? fee : null),
              collectedById: data.collectNow ? user.id : null,
              collectedAt: data.collectNow ? new Date() : null,
              bookedById: user.id,
              isReportVisit,
            } as any,
          });
        });
        if (data.collectNow && fee > 0 && !isReportVisit) {
          try {
            await prisma.walkInEarning.create({ data: { doctorId: doctor.id, chamberId: (sched as any).chamberId || null, appointmentId: appt.id, localPatientId: data.localPatientId || null, patientName: name, amount: fee, method: 'CASH', serviceType: 'CONSULTATION', description: 'Serial #' + appt.serialNo + ' (reception)' } as any });
          } catch (e) { console.error('[RECEPTION_EARNING]', e); }
        }
        return NextResponse.json({ success: true, serialNo: appt.serialNo, time: appt.time, id: appt.id }, { status: 201 });
      } catch (e: any) {
        if (e?.message === 'FULL') return errorResponse(ErrorCodes.CONFLICT, 'All serials for this session are taken', 409);
        if (e?.code === 'P2002' && attempt < 3) { await new Promise((r) => setTimeout(r, 50 + attempt * 70)); continue; }
        throw e;
      }
    }
    return errorResponse(ErrorCodes.CONFLICT, 'Could not allocate serial, please try again', 409);
  } catch (error: any) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    console.error('[RECEPTION_SERIAL]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed', 500);
  }
}

export async function PATCH(req: Request) {
  const c = await ctx();
  if (c.err) return c.err;
  const { user, doctor } = c as any;
  try {
    const b = z.object({ id: z.string(), action: z.enum(['ARRIVED', 'COLLECT_FEE', 'NO_SHOW', 'CANCEL', 'LINK_PATIENT', 'START', 'DONE']), fee: z.coerce.number().min(0).optional() }).parse(await req.json());
    const appt = await prisma.appointment.findUnique({ where: { id: b.id } });
    if (!appt || appt.doctorId !== doctor.id) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
    let data: any = {};
    if (b.action === 'LINK_PATIENT') {
      if (appt.localPatientId) return NextResponse.json({ success: true, localPatientId: appt.localPatientId });
      if (appt.patientId) return NextResponse.json({ success: true, localPatientId: null, onlinePatientId: appt.patientId });
      const lp = await prisma.localPatient.create({ data: { doctorId: doctor.id, name: appt.walkInName || 'Patient', phone: appt.walkInPhone || null } });
      await prisma.appointment.update({ where: { id: appt.id }, data: { localPatientId: lp.id } });
      return NextResponse.json({ success: true, localPatientId: lp.id });
    }
    if (b.action === 'START') {
      if (!appt.arrivedAt) data.arrivedAt = new Date();
    }
    if (b.action === 'DONE') {
      data = { status: 'COMPLETED', completedAt: new Date() };
    }
    if (b.action === 'ARRIVED') data = { arrivedAt: new Date() };
    if (b.action === 'NO_SHOW') data = { status: 'NO_SHOW', noShowAt: new Date() };
    if (b.action === 'CANCEL') data = { status: 'CANCELLED', cancelledAt: new Date(), cancelledById: user.id, cancelledBy: user.role === 'DOCTOR' ? 'DOCTOR' : 'DOCTOR', cancelReason: 'Cancelled at reception' };
    if (b.action === 'COLLECT_FEE') {
      if (appt.paymentStatus === 'PAID') return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Already paid', 400);
      const fee = b.fee != null ? b.fee : Number(appt.consultationFee || 0);
      data = { paymentStatus: 'PAID', feeCollected: fee, collectedById: user.id, collectedAt: new Date(), consultationFee: fee };
    }
    await prisma.appointment.update({ where: { id: b.id }, data });
    if (b.action === 'COLLECT_FEE') {
      try {
        await prisma.walkInEarning.create({ data: { doctorId: doctor.id, chamberId: (appt as any).chamberId || null, appointmentId: appt.id, localPatientId: appt.localPatientId || null, patientName: appt.walkInName || 'Patient', amount: data.feeCollected, method: 'CASH', serviceType: 'CONSULTATION', description: 'Serial #' + appt.serialNo + ' (reception)' } as any });
      } catch (e) { console.error('[RECEPTION_EARNING]', e); }
    }
    if ((b.action === 'CANCEL' || b.action === 'NO_SHOW') && appt.paymentStatus === 'PAID' && appt.feeCollected != null) {
      await prisma.walkInEarning.updateMany({ where: { appointmentId: appt.id, voidedAt: null }, data: { voidedAt: new Date(), voidedReason: b.action === 'CANCEL' ? 'Cancelled at reception' : 'No-show', status: 'VOIDED' as any } });
    }
    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    console.error('[RECEPTION_PATCH]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed', 500);
  }
}
