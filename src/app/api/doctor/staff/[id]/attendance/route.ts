export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { getDoctorContext } from '@/lib/auth/doctor-context';
import { dhakaDateKey } from '@/lib/doctor/tz';

// Attendance: shudhu oi doctor (staff-er malik) othoba staff nije.
// Age jekono login kora user jekono staff-er check-in/out korte parto,
// ar tarikh chhilo UTC (Dhaka bhore ager din dekhaito).

async function authorize(id: string) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN', 'DOCTOR_STAFF']);
  if (auth.error) return { err: auth.error };
  const user = auth.user!;
  const staff = await prisma.doctorStaff.findUnique({ where: { id } });
  if (!staff) return { err: errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Staff not found', 404) };
  if (user.role === 'SUPER_ADMIN' || staff.userId === user.id) return { staff };
  const doctor = await getDoctorContext(user);
  if (!doctor || staff.doctorId !== doctor.id) {
    return { err: errorResponse(ErrorCodes.FORBIDDEN, 'Not yours', 403) };
  }
  return { staff };
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { err } = await authorize(id);
  if (err) return err;
  const attendance = await prisma.staffAttendance.findMany({
    where: { staffId: id }, orderBy: { checkInAt: 'desc' }, take: 60,
  });
  return NextResponse.json({ success: true, attendance });
}

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { staff, err } = await authorize(id);
  if (err) return err;
  if (staff!.status !== 'ACTIVE') {
    return errorResponse(ErrorCodes.FORBIDDEN, 'Staff active na — attendance hobe na', 403);
  }
  const today = dhakaDateKey(new Date());
  const existing = await prisma.staffAttendance.findFirst({
    where: { staffId: id, date: today, checkOutAt: null },
  });
  if (existing) {
    const updated = await prisma.staffAttendance.update({
      where: { id: existing.id }, data: { checkOutAt: new Date() },
    });
    return NextResponse.json({ success: true, attendance: updated, action: 'CHECKOUT' });
  }
  const created = await prisma.staffAttendance.create({ data: { staffId: id, date: today } });
  return NextResponse.json({ success: true, attendance: created, action: 'CHECKIN' }, { status: 201 });
}
