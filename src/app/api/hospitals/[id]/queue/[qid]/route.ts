import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, requireHospitalAccess, type HospitalRole } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { notifyUser } from '@/lib/hospital-notify';

const QUEUE_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'RECEPTIONIST', 'DOCTOR', 'NURSE'];
const schema = z.object({ action: z.enum(['CALL', 'DONE', 'SKIP', 'RESET', 'CANCEL', 'NO_SHOW', 'RESCHEDULE']), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), time: z.string().regex(/^\d{2}:\d{2}$/).optional() });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; qid: string }> }) {
  const { id, qid } = await params;
  const access = await requireHospitalAccess(id, { roles: QUEUE_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;

  try {
    const { action, date, time } = schema.parse(await req.json());
    const row = await prisma.hospitalAppointment.findFirst({
      where: { id: qid, hospitalId: id },
      select: { id: true, branchId: true, doctorId: true, tokenNo: true, appointmentId: true, appointment: { select: { status: true, patientId: true } } },
    });
    if (!row || !canAccessBranch(member, row.branchId)) {
      return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
    }

    if ((action === 'CALL' || action === 'DONE') && ['CANCELLED', 'NO_SHOW'].includes(String(row.appointment.status))) {
      return errorResponse(ErrorCodes.CONFLICT, 'This appointment was cancelled', 409);
    }

    if (action === 'RESCHEDULE') {
      if (!date) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'New date required', 400);
      if (['CANCELLED','NO_SHOW','COMPLETED'].includes(String(row.appointment.status))) return errorResponse(ErrorCodes.CONFLICT,'Appointment already closed',409);
      const agg = await prisma.hospitalAppointment.aggregate({ where: { branchId: row.branchId, doctorId: row.doctorId, queueDate: date, id: { not: qid } }, _max: { tokenNo: true } });
      await prisma.appointment.update({ where: { id: row.appointmentId }, data: { date, ...(time ? { time } : {}), status: 'RESCHEDULED' as any } });
      await prisma.hospitalAppointment.update({ where: { id: qid }, data: { queueDate: date, tokenNo: (agg._max.tokenNo || 0) + 1, queueStatus: 'WAITING', calledAt: null, completedAt: null } });
      await prisma.appointmentStatusHistory.create({ data: { appointmentId: row.appointmentId, fromStatus: row.appointment?.status ?? null, toStatus: 'RESCHEDULED', changedById: user.id, reason: `Rescheduled to ${date}${time ? ' ' + time : ''}` } }).catch(()=>{});
      if (row.appointment?.patientId) await notifyUser({ userId: row.appointment.patientId, title: 'Appointment rescheduled', message: `Your appointment was moved to ${date}${time ? ' at ' + time : ''}.`, link: '/dashboard/appointments' }).catch(()=>{});
      return NextResponse.json({ success: true });
    }
    const now = new Date();
    if (action === 'CANCEL' || action === 'NO_SHOW') {
      if (['CANCELLED','NO_SHOW','COMPLETED'].includes(String(row.appointment.status))) return errorResponse(ErrorCodes.CONFLICT,'Appointment already closed',409);
      const st = action === 'CANCEL' ? 'CANCELLED' : 'NO_SHOW';
      await prisma.appointment.update({ where: { id: row.appointmentId }, data: { status: st as any } });
      await prisma.hospitalAppointment.update({ where: { id: qid }, data: { queueStatus: 'SKIPPED' } });
      await prisma.appointmentStatusHistory.create({ data: { appointmentId: row.appointmentId, fromStatus: row.appointment?.status ?? null, toStatus: st, changedById: user.id, reason: 'From hospital queue' } }).catch(()=>{});
      if (row.appointment?.patientId) await notifyUser({ userId: row.appointment.patientId, title: action==='CANCEL'?'Appointment cancelled':'Marked no-show', message: `Token #${row.tokenNo} ${action==='CANCEL'?'was cancelled by the hospital':'was marked no-show'}.`, link: '/dashboard/appointments' }).catch(()=>{});
      return NextResponse.json({ success: true });
    }
    const rules = {
      CALL: { from: ['WAITING', 'SKIPPED'], data: { queueStatus: 'IN_CONSULTATION', calledAt: now } },
      DONE: { from: ['IN_CONSULTATION', 'WAITING'], data: { queueStatus: 'DONE', completedAt: now } },
      SKIP: { from: ['WAITING', 'IN_CONSULTATION'], data: { queueStatus: 'SKIPPED' } },
      RESET: { from: ['SKIPPED'], data: { queueStatus: 'WAITING' } },
    } as const;
    const rule = rules[action];

    const r = await prisma.hospitalAppointment.updateMany({
      where: { id: qid, queueStatus: { in: rule.from as any } },
      data: rule.data as any,
    });
    if (r.count === 0) {
      return errorResponse(ErrorCodes.CONFLICT, 'Status already changed. Refresh and try again.', 409);
    }
    if (action === 'DONE' && row.appointmentId) {
      const done = await prisma.appointment.updateMany({
        where: { id: row.appointmentId, status: { in: ['REQUESTED', 'CONFIRMED', 'PATIENT_CONFIRMED', 'RESCHEDULED'] } },
        data: { status: 'COMPLETED', completedAt: now },
      });
      if (done.count > 0) {
        await prisma.appointmentStatusHistory.create({
          data: { appointmentId: row.appointmentId, fromStatus: row.appointment?.status ?? null, toStatus: 'COMPLETED', changedById: user.id, reason: 'Completed from hospital queue' },
        });
        if (row.appointment?.patientId) {
          await notifyUser({
            userId: row.appointment.patientId,
            title: 'Visit completed',
            message: `Your visit (token #${row.tokenNo}) is complete. Get well soon.`,
            link: '/dashboard/appointments',
          });
        }
      }
    }
    if (action === 'CALL' && row.appointment?.patientId) {
      await notifyUser({
        userId: row.appointment.patientId,
        title: 'Your token is called',
        message: `Your token #${row.tokenNo} has been called. Please proceed to the doctor's room.`,
        link: '/dashboard/appointments',
      });
    }
    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    }
    console.error('[HOSPITAL_QUEUE]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Queue update failed', 500);
  }
}
