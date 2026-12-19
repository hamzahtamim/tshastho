export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { getDoctorContext } from '@/lib/auth/doctor-context';
import { dhakaDateKey } from '@/lib/doctor/tz';

// Appointment status change — dashboard + appointments page duitai use kore.
// Age: ownership check chhilo na (jekono doctor/staff onner appointment
// bodlate parto), REJECTED enum-e na thakay reject crash korto, ar past
// appointment-eo accept/complete chalto. Ekhon:
//  - shudhu nijer (ba nijer doctor-er staff) appointment
//  - REJECTED -> CANCELLED (cancelReason-e karon thake)
//  - state machine + past block: past appointment PURAPURI locked —
//    accept/complete/reschedule/cancel/no-show shob bondho (hisab/history
//    bodlabe na); purono REQUESTED dashboard-e 'Expired' label-e thake.
//  - future appointment complete/no-show hobe na
//  - cancel/no-show-e PENDING earning CANCELLED (hisab theke bad);
//    complete-e earning AVAILABLE (na thakle toiri — online booking-e
//    earning thakei, tobu data-gap-e hisab harabe na)
//  - status history + patient notification
const ACTIVE = ['REQUESTED', 'CONFIRMED', 'PATIENT_CONFIRMED', 'RESCHEDULED'];
const CONFIRMED_LIKE = ['CONFIRMED', 'PATIENT_CONFIRMED', 'RESCHEDULED'];

export async function POST(req: Request) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;
  const user = auth.user!;

  try {
    const body = await req.json();
    const { appointmentId, newDate, newTime, reason } = body;
    let status = String(body.status || '');
    if (!appointmentId || !status) {
      return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
    }
    if (status === 'REJECTED') status = 'CANCELLED';
    if (![...ACTIVE, 'COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(status)) {
      return NextResponse.json({ message: 'Unknown status: ' + status }, { status: 400 });
    }

    const doctor: any = await getDoctorContext(user);
    if (!doctor) return NextResponse.json({ message: 'Doctor not found' }, { status: 404 });

    const apt: any = await prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!apt || apt.doctorId !== doctor.id) {
      return NextResponse.json({ message: 'Appointment not found' }, { status: 404 });
    }

    const today = dhakaDateKey(new Date());
    const isPast = apt.date < today;
    const isFuture = apt.date > today;
    const from = apt.status as string;
    const bad = (message: string) => NextResponse.json({ message }, { status: 400 });

    const updateData: any = { status };

    if (status === 'CONFIRMED') {
      if (!['REQUESTED', 'RESCHEDULED'].includes(from)) return bad('Only a requested appointment can be accepted');
      if (isPast) return bad('Past appointment accept kora jabe na — cancel kore din');
      updateData.doctorConfirmedAt = new Date();
    } else if (status === 'COMPLETED') {
      if (!CONFIRMED_LIKE.includes(from)) return bad('Age appointment confirm korun');
      if (isPast) return bad('Past appointment complete kora bondho — no-show ba cancel korun');
      if (isFuture) return bad('Future appointment ekhon complete kora jabe na');
      updateData.completedAt = new Date();
      if (body.notes) updateData.consultationNotes = body.notes;
    } else if (status === 'NO_SHOW') {
      if (!CONFIRMED_LIKE.includes(from)) return bad('Shudhu confirmed appointment-e no-show dewa jay');
      if (isPast) return bad('Past appointment locked — no-show dewa jabe na');
      if (isFuture) return bad('Future appointment-e no-show dewa jabe na');
      updateData.noShowAt = new Date();
    } else if (status === 'CANCELLED') {
      if (!ACTIVE.includes(from)) return bad('Ei appointment ar cancel kora jabe na');
      if (isPast) return bad('Past appointment locked — cancel kora jabe na');
      updateData.cancelledAt = new Date();
      updateData.cancelledById = user.id;
      updateData.cancelledBy = 'DOCTOR';
      updateData.cancelReason = reason || 'Cancelled by doctor';
    } else if (status === 'RESCHEDULED') {
      if (!ACTIVE.includes(from)) return bad('Ei appointment reschedule kora jabe na');
      if (isPast) return bad('Past appointment reschedule kora jabe na');
      if (!newDate || !newTime) return bad('New date and time required');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(newDate)) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(newTime))) return bad('New date/time format thik nei');
      if (String(newDate) < today) return bad('Notun date ajker age hote parbe na');
      updateData.date = newDate;
      updateData.time = newTime;
      updateData.previousDate = apt.date;
      updateData.previousTime = apt.time;
      updateData.rescheduledAt = new Date();
      updateData.rescheduledById = user.id;
      updateData.rescheduleReason = reason || 'Rescheduled by doctor';
    } else {
      return bad('Ei status ekhan theke set kora jabe na');
    }

    const appointment = await prisma.$transaction(async (tx) => {
      const updated = await tx.appointment.update({
        where: { id: appointmentId },
        data: updateData,
        include: {
          doctor: { include: { user: { select: { id: true, name: true, email: true, phone: true, avatarUrl: true } } } },
          patient: { select: { id: true, name: true, phone: true, email: true } },
        },
      });

      await tx.appointmentStatusHistory.create({
        data: {
          appointmentId, fromStatus: from, toStatus: status,
          changedById: user.id, reason: reason || updateData.cancelReason || null,
        },
      }).catch(() => {});

      if (status === 'COMPLETED') {
        const existing = await tx.doctorEarning.findUnique({ where: { appointmentId } });
        if (existing) {
          if (existing.status === 'PENDING') {
            await tx.doctorEarning.update({ where: { id: existing.id }, data: { status: 'AVAILABLE' } });
          }
        } else if (apt.patientId) {
          await tx.doctorEarning.create({
            data: {
              doctorId: apt.doctorId, appointmentId, patientId: apt.patientId,
              grossAmount: Number(apt.consultationFee || 0),
              netAmount: Number(apt.consultationFee || 0),
              status: 'AVAILABLE',
            },
          });
        }
      }

      if (status === 'CANCELLED' || status === 'NO_SHOW') {
        // PENDING earning hisab theke bad; AVAILABLE/PAID taka niye
        // refund-er siddhanto alada — chupchap bodlano hobe na.
        await tx.doctorEarning.updateMany({
          where: { appointmentId, status: 'PENDING' },
          data: { status: 'CANCELLED' },
        });
      }

      return updated;
    });

    if (appointment.patientId) {
      const docName = (appointment as any).doctor?.user?.name ?? 'Doctor';
      const msgs: Record<string, [string, string]> = {
        CONFIRMED: ['✅ Appointment Confirmed!', `Dr. ${docName} confirmed your appointment on ${appointment.date} at ${appointment.time}`],
        CANCELLED: ['❌ Appointment Cancelled', `Dr. ${docName} cancelled your appointment on ${apt.date} at ${apt.time}.${reason ? ' Reason: ' + reason : ''}`],
        RESCHEDULED: ['🔄 Appointment Rescheduled', `Dr. ${docName} rescheduled your appointment to ${newDate} at ${newTime}.`],
        COMPLETED: ['Appointment Completed', `Your appointment with Dr. ${docName} has been marked completed.`],
        NO_SHOW: ['Appointment Missed', `You were marked absent for your appointment on ${apt.date} at ${apt.time}.`],
      };
      const m = msgs[status];
      if (m) {
        await prisma.notification.create({
          data: {
            userId: appointment.patientId, title: m[0], message: m[1],
            type: status.toLowerCase(), category: 'APPOINTMENT',
            link: '/dashboard/appointments',
          },
        }).catch(() => {});
      }
    }

    return NextResponse.json({ success: true, message: 'Updated successfully', appointment }, { status: 200 });
  } catch (error) {
    console.error('[UPDATE_APPT_ERROR]', error);
    return NextResponse.json({ message: 'Error', error: String(error) }, { status: 500 });
  }
}
