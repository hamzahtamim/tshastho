import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { z } from 'zod';
import { getDoctorContext } from '@/lib/auth/doctor-context';

const schema = z.object({
  role: z.enum(['RECEPTIONIST', 'ASSISTANT', 'NURSE', 'COMPOUNDER', 'MANAGER', 'OTHER']).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'REMOVED']).optional(),
  // default nei: partial update-e na-deya permission ulta-palta hobe na,
  // existing permission-er sathe merge hobe.
  permissions: z.object({
    canViewAppointments: z.boolean().optional(),
    canBookAppointments: z.boolean().optional(),
    canCreateLocalRx: z.boolean().optional(),
    canRecordEarnings: z.boolean().optional(),
    canViewPatients: z.boolean().optional(),
    canEditPatients: z.boolean().optional(),
  }).optional(),
  notes: z.string().optional(),
  chamberIds: z.array(z.string()).optional(),
});

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const { id } = await params;

  const staff = await prisma.doctorStaff.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      chamberAssignments: { include: { chamber: true } },
      attendances: { orderBy: { checkInAt: 'desc' }, take: 30 },
    },
  });

  if (!staff) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Staff not found', 404);

  if (user.role !== 'SUPER_ADMIN') {
    const doctor = await await getDoctorContext(user);
    if (!doctor || staff.doctorId !== doctor.id) {
      return errorResponse(ErrorCodes.FORBIDDEN, 'Not yours', 403);
    }
  }

  return NextResponse.json({ success: true, staff });
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const { id } = await params;

  try {
    const body = await req.json();
    const data = schema.parse(body);

    const staff = await prisma.doctorStaff.findUnique({ where: { id } });
    if (!staff) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Staff not found', 404);

    if (user.role !== 'SUPER_ADMIN') {
      const doctor = await await getDoctorContext(user);
      if (!doctor || staff.doctorId !== doctor.id) {
        return errorResponse(ErrorCodes.FORBIDDEN, 'Not yours', 403);
      }
    }

    const update: any = {};
    if (data.role) update.role = data.role;
    if (data.status) update.status = data.status;
    if (data.permissions) update.permissions = { ...((staff.permissions as any) || {}), ...data.permissions };
    if (data.notes !== undefined) update.notes = data.notes;

    if (data.status === 'REMOVED') update.leftAt = new Date();
    if (data.status === 'ACTIVE') update.leftAt = null;
    const chamberIds = data.chamberIds !== undefined ? [...new Set(data.chamberIds)] : undefined;
    if (chamberIds?.length) {
      const owned = await prisma.doctorChamber.count({ where: { id: { in: chamberIds }, doctorId: staff.doctorId } });
      if (owned !== chamberIds.length) return errorResponse(ErrorCodes.FORBIDDEN, 'Chamber not yours', 403);
    }
    const updated = await prisma.$transaction(async (tx: any) => {
      if (chamberIds !== undefined) {
        await tx.staffChamberAssignment.deleteMany({ where: { staffId: id } });
        if (chamberIds.length > 0) {
          await tx.staffChamberAssignment.createMany({ data: chamberIds.map((cid) => ({ staffId: id, chamberId: cid })) });
        }
      }
      const u = await tx.doctorStaff.update({ where: { id }, data: update });
      if (data.status) {
        await tx.user.update({ where: { id: staff.userId }, data: { isActive: data.status === 'ACTIVE' } });
      }
      return u;
    });

    return NextResponse.json({ success: true, staff: updated });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    }
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed', 500);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const { id } = await params;

  const staff = await prisma.doctorStaff.findUnique({ where: { id } });
  if (!staff) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Staff not found', 404);

  if (user.role !== 'SUPER_ADMIN') {
    const doctor = await await getDoctorContext(user);
    if (!doctor || staff.doctorId !== doctor.id) {
      return errorResponse(ErrorCodes.FORBIDDEN, 'Not yours', 403);
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.doctorStaff.update({
      where: { id },
      data: { status: 'REMOVED', leftAt: new Date() },
    });
    await tx.user.update({
      where: { id: staff.userId },
      data: { isActive: false },
    });
  });

  return NextResponse.json({ success: true });
}
