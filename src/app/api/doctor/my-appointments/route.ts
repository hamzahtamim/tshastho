import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/user';
import { getDoctorContext } from '@/lib/auth/doctor-context';
import { dhakaDateKey } from '@/lib/doctor/tz';

export const dynamic = 'force-dynamic';

// Dashboard + appointments page duitar-i source. Shape ager motoi
// ({ success, doctor, appointments }), shudhu prottek appointment-e
// chamber / video session / prescription / earning jog hoyeche jate
// card-e chamber, type, payment, Rx, video-join shob dekhano jay.
// today = Asia/Dhaka date, jate browser timezone bhul holeo
// today/upcoming/past bhag thik thake.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!['DOCTOR', 'DOCTOR_STAFF', 'SUPER_ADMIN'].includes(user.role)) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
  }

  try {
    const doctor: any = await getDoctorContext(user);
    if (!doctor) {
      return NextResponse.json({ error: 'Doctor record missing in database for this user.' }, { status: 404 });
    }

    const [rows, schedules] = await Promise.all([
      prisma.appointment.findMany({
        where: { doctorId: doctor.id },
        include: {
          patient: { select: { id: true, name: true, phone: true, email: true } },
          localPatient: { select: { id: true, name: true, phone: true } },
          telemedicine: { select: { id: true, status: true, type: true } },
          prescriptions: { select: { id: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 1 },
          earning: { select: { status: true, netAmount: true } },
        } as any,
        orderBy: { createdAt: 'desc' },
        take: 1000,
      }) as Promise<any[]>,
      prisma.doctorSchedule.findMany({
        where: { doctorId: doctor.id },
        select: {
          id: true, chamberAddress: true, slotType: true,
          chamber: { select: { id: true, name: true, address: true, area: true, city: true } },
        },
      }),
    ]);

    const today = dhakaDateKey(new Date());
    const schedById = new Map(schedules.map((s: any) => [s.id, s]));
    const appointments = rows.map((a: any) => {
      const sched = a.scheduleId ? schedById.get(a.scheduleId) : null;
      return {
        ...a,
        isPast: a.date < today,
        isExpired: a.date < today && ['REQUESTED', 'CONFIRMED', 'PATIENT_CONFIRMED', 'RESCHEDULED'].includes(a.status),
        consultationFee: Number(a.consultationFee || 0),
        feeCollected: a.feeCollected != null ? Number(a.feeCollected) : null,
        chamberName: sched?.chamber?.name || null,
        chamberAddress:
          sched?.chamber?.address || sched?.chamberAddress || doctor.chamberAddress || null,
        prescription: a.prescriptions?.[0] || null,
        earning: a.earning
          ? { status: a.earning.status, netAmount: Number(a.earning.netAmount || 0) }
          : null,
      };
    });

    return NextResponse.json({
      success: true,
      doctor,
      appointments,
      today,
    });
  } catch (error: any) {
    console.error('[DOCTOR_APPTS_ERROR]', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch data' }, { status: 500 });
  }
}
