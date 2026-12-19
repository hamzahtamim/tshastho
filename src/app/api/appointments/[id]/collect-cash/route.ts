import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/user';
import { getDoctorContext } from '@/lib/auth/doctor-context';
import { dhakaDateKey } from '@/lib/doctor/tz';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || !['DOCTOR','DOCTOR_STAFF'].includes(user.role)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;

  try {
    const appointment = await prisma.appointment.findUnique({ where: { id } });
    if (!appointment) return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });

    // Verify this appointment belongs to this doctor
    const doctor: any = await getDoctorContext(user);
    if (!doctor || doctor.id !== appointment.doctorId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    if (appointment.paymentStatus === 'PAID') return NextResponse.json({ error: 'Already paid' }, { status: 400 });
    if (['CANCELLED', 'NO_SHOW'].includes(appointment.status)) return NextResponse.json({ error: 'Cancelled/no-show appointment-e cash neya jabe na' }, { status: 400 });
    if (appointment.date < dhakaDateKey(new Date())) return NextResponse.json({ error: 'Past appointment-e cash collect bondho' }, { status: 400 });

    await prisma.$transaction(async (tx) => {
      // 1. Update appointment
      await tx.appointment.update({
        where: { id },
        data: { paymentStatus: 'PAID', feeCollected: Number(appointment.consultationFee || 0), collectedById: user.id, collectedAt: new Date() },
      });

      // 2. Update Doctor Earning
      const existing = await tx.doctorEarning.findUnique({ where: { appointmentId: id } });
      if (existing) {
        if (existing.status === 'PENDING') {
          await tx.doctorEarning.update({ where: { id: existing.id }, data: { status: 'AVAILABLE' } });
        }
      } else if (appointment.patientId) {
        await tx.doctorEarning.create({
          data: {
            doctorId: appointment.doctorId, appointmentId: id, patientId: appointment.patientId,
            grossAmount: Number(appointment.consultationFee || 0),
            netAmount: Number(appointment.consultationFee || 0),
            status: 'AVAILABLE',
          },
        });
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to collect cash' }, { status: 500 });
  }
}
