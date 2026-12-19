import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { z } from 'zod';
import crypto from 'crypto';
import { getDoctorContext } from '@/lib/auth/doctor-context';

const schema = z.object({
  appointmentId: z.string().optional(),
  doctorId: z.string().min(1),
  type: z.enum(['VIDEO', 'AUDIO', 'CHAT']).default('VIDEO'),
  scheduledAt: z.string().optional(),
});

function generateRoomId() {
  return 'tsh-' + crypto.randomBytes(8).toString('hex');
}

// Appointment-er status thekei session status: cancel/complete/no-show hole
// session SCHEDULED dekhiye 'Active' tab-e atke thakbe na. Somoy par hoye
// gele SCHEDULED/WAITING = MISSED.
function effectiveStatus(s: any): string {
  const a = s.appointment?.status;
  if (a === 'CANCELLED') return 'CANCELLED';
  if (a === 'COMPLETED') return 'COMPLETED';
  if (a === 'NO_SHOW') return 'MISSED';
  if (['SCHEDULED', 'WAITING'].includes(s.status) && s.scheduledAt
      && new Date(s.scheduledAt).getTime() < Date.now() - 2 * 3600000) return 'MISSED';
  return s.status;
}

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  const user = auth.user!;

  // If doctor, show doctor's sessions; if patient, show patient's sessions
  const doctor = await getDoctorContext(user);
  const where = doctor ? { doctorId: doctor.id } : { patientId: user.id };

  const sessions = await prisma.telemedicineSession.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      doctor: { include: { user: { select: { id: true, name: true } } } },
      patient: { select: { id: true, name: true, email: true, phone: true } },
      appointment: { select: { id: true, status: true, date: true, time: true } },
    },
  });

  // Duplicate session (booking-e ekta + client POST-e arekta) ek appointment-e
  // ekbar-i dekhabe: active/latest ta rekhe baki bad.
  const byAppt = new Map<string, any>();
  const singles: any[] = [];
  for (const s of sessions as any[]) {
    const eff = { ...s, status: effectiveStatus(s) };
    if (!s.appointmentId) { singles.push(eff); continue; }
    const prev = byAppt.get(s.appointmentId);
    const rank = (x: any) => (['ACTIVE', 'WAITING', 'SCHEDULED'].includes(x.status) ? 2 : x.status === 'COMPLETED' ? 1 : 0);
    if (!prev || rank(eff) > rank(prev)) byAppt.set(s.appointmentId, eff);
  }
  const deduped = [...byAppt.values(), ...singles]
    .sort((a, b) => new Date(b.scheduledAt || b.createdAt).getTime() - new Date(a.scheduledAt || a.createdAt).getTime());

  return NextResponse.json({ success: true, sessions: deduped });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  const user = auth.user!;

  try {
    const body = await req.json();
    const data = schema.parse(body);

    const doctor = await prisma.doctor.findUnique({ where: { id: data.doctorId } });
    if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);

    // Appointment thakle: nijer appointment hote hobe, doctor milte hobe,
    // ar session age thekei thakle notun duplicate na baniye oitai ferot.
    if (data.appointmentId) {
      const appt = await prisma.appointment.findUnique({ where: { id: data.appointmentId } });
      const me = await getDoctorContext(user);
      const mine = appt && (appt.patientId === user.id || (me && appt.doctorId === me.id));
      if (!appt || !mine) return errorResponse(ErrorCodes.FORBIDDEN, 'Ei appointment apnar na', 403);
      if (appt.doctorId !== data.doctorId) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Doctor appointment-er shathe mile na', 400);
      if (['CANCELLED', 'NO_SHOW', 'COMPLETED'].includes(appt.status)) {
        return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Ei appointment shesh — video session hobe na', 400);
      }
      const existing = await prisma.telemedicineSession.findFirst({
        where: { appointmentId: data.appointmentId, status: { in: ['SCHEDULED', 'WAITING', 'ACTIVE'] as any } },
        orderBy: { createdAt: 'desc' },
      });
      if (existing) return NextResponse.json({ success: true, session: existing, duplicate: false, existing: true });
    } else if (user.role === 'DOCTOR' || user.role === 'DOCTOR_STAFF') {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Appointment chara session banano jabe na', 400);
    }

    const session = await prisma.telemedicineSession.create({
      data: {
        doctorId: data.doctorId,
        patientId: user.id,
        appointmentId: data.appointmentId || null,
        roomId: generateRoomId(),
        type: data.type,
        status: 'SCHEDULED',
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
      },
    });

    // Notify doctor
    if (doctor.userId) await prisma.notification.create({
      data: {
        userId: doctor.userId!,
        title: 'New Telemedicine Session',
        message: `Patient booked a ${data.type.toLowerCase()} consultation.`,
        type: 'info',
        category: 'TELEMEDICINE',
        link: '/doctor/telemedicine',
      },
    }).catch(() => {});

    return NextResponse.json({ success: true, session }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    }
    console.error('[TELEMEDICINE_CREATE]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed', 500);
  }
}
