import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { z } from 'zod';
import { getDoctorContext } from '@/lib/auth/doctor-context';

const isValidTimezone = (tz: string) => {
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; }
};

const schema = z.object({
  name: z.string().min(2).optional(),
  address: z.string().min(3).optional(),
  area: z.string().optional(),
  city: z.string().optional(),
  phone: z.string().optional(),
  gpsLatitude: z.coerce.number().min(-90).max(90).optional(),
  gpsLongitude: z.coerce.number().min(-180).max(180).optional(),
  mapUrl: z.string().optional(),
  defaultFee: z.coerce.number().finite().min(0).max(100000).optional(),
  isPrimary: z.boolean().optional(),
  isActive: z.boolean().optional(),
  operatingHours: z.string().optional(),
  notes: z.string().optional(),
  timezone: z.string().refine(isValidTimezone, 'Invalid timezone').optional(),
});

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const { id } = await params;

  try {
    const body = await req.json();
    const data = schema.parse(body);

    const chamber = await prisma.doctorChamber.findUnique({ where: { id } });
    if (!chamber) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Chamber not found', 404);

    const doctor = await await getDoctorContext(user);
    if (user.role !== 'SUPER_ADMIN' && (!doctor || chamber.doctorId !== doctor.id)) {
      return errorResponse(ErrorCodes.FORBIDDEN, 'Not yours', 403);
    }

    // Duplicate naam+thikana conflict (nijeke baad diye)
    if (data.name || data.address) {
      const dup = await prisma.doctorChamber.findFirst({
        where: {
          doctorId: chamber.doctorId, isActive: true, id: { not: id },
          name: { equals: (data.name || chamber.name).trim(), mode: 'insensitive' },
          address: { equals: (data.address || chamber.address).trim(), mode: 'insensitive' },
        },
        select: { id: true },
      });
      if (dup) return errorResponse(ErrorCodes.CONFLICT, 'Ei naam o thikanay arekta chamber ache.', 409);
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (data.isPrimary) {
        await tx.doctorChamber.updateMany({
          where: { doctorId: chamber.doctorId, id: { not: id } },
          data: { isPrimary: false },
        });
      }
      return tx.doctorChamber.update({ where: { id }, data });
    });

    return NextResponse.json({ success: true, chamber: updated });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    }
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed', 500);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const { id } = await params;

  const chamber = await prisma.doctorChamber.findUnique({ where: { id } });
  if (!chamber) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Chamber not found', 404);

  if (user.role !== 'SUPER_ADMIN') {
    const doctor = await await getDoctorContext(user);
    if (!doctor || chamber.doctorId !== doctor.id) {
      return errorResponse(ErrorCodes.FORBIDDEN, 'Not yours', 403);
    }
  }

  // Active schedule thakle chupchap bondho na — slot hothat gayeb hobe.
  // ?cascade=1 dile schedule-guloo bondho kore chamber bondho hoy.
  const activeSchedules = await prisma.doctorSchedule.count({ where: { chamberId: id, isActive: true } });
  const cascade = new URL(req.url).searchParams.get('cascade') === '1';
  if (activeSchedules > 0 && !cascade) {
    return errorResponse(
      ErrorCodes.CONFLICT,
      `Ei chamber-e ${activeSchedules}ti active schedule ache. Age Schedule page theke segulo soran, ba chamber shoho schedule bondho korte confirm korun.`,
      409
    );
  }
  await prisma.$transaction(async (tx) => {
    if (activeSchedules > 0) {
      await tx.doctorSchedule.updateMany({ where: { chamberId: id }, data: { isActive: false } });
    }
    await tx.doctorChamber.update({ where: { id }, data: { isActive: false, isPrimary: false } });
  });
  return NextResponse.json({ success: true, closedSchedules: activeSchedules });
}
