import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { z } from 'zod';
import { getDoctorContext } from '@/lib/auth/doctor-context';

async function getDoctor(user: any) {
  return await getDoctorContext(user);
}

const isValidTimezone = (tz: string) => {
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; }
};

const schema = z.object({
  name: z.string().min(2),
  address: z.string().min(3),
  area: z.string().optional(),
  city: z.string().optional(),
  phone: z.string().optional(),
  gpsLatitude: z.coerce.number().min(-90).max(90).optional(),
  gpsLongitude: z.coerce.number().min(-180).max(180).optional(),
  mapUrl: z.string().optional(),
  defaultFee: z.coerce.number().finite().min(0).max(100000).default(0),
  isPrimary: z.boolean().default(false),
  operatingHours: z.string().optional(),
  notes: z.string().optional(),
  timezone: z.string().refine(isValidTimezone, 'Invalid timezone').default('Asia/Dhaka'),
});

export async function GET() {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const doctor = await getDoctor(user);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);

  const chambers = await prisma.doctorChamber.findMany({
    where: { doctorId: doctor.id, isActive: true },
    orderBy: [{ isPrimary: 'desc' }, { name: 'asc' }],
    include: { _count: { select: { schedules: { where: { isActive: true } } } } },
  });

  return NextResponse.json({ success: true, chambers });
}

export async function POST(req: Request) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const doctor = await getDoctor(user);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);

  try {
    const body = await req.json();
    const data = schema.parse(body);

    // Ek-i naam+thikana diye duplicate chamber na (conflict)
    const dup = await prisma.doctorChamber.findFirst({
      where: {
        doctorId: doctor.id, isActive: true,
        name: { equals: data.name.trim(), mode: 'insensitive' },
        address: { equals: data.address.trim(), mode: 'insensitive' },
      },
      select: { id: true },
    });
    if (dup) return errorResponse(ErrorCodes.CONFLICT, 'Ei naam o thikanay chamber agei ache. Oita edit korun, notun banaben na.', 409);

    // Prothom chamber automatic primary; primary bodlano transaction-e
    const existingCount = await prisma.doctorChamber.count({ where: { doctorId: doctor.id, isActive: true } });
    const makePrimary = data.isPrimary || existingCount === 0;
    const chamber = await prisma.$transaction(async (tx) => {
      if (makePrimary) {
        await tx.doctorChamber.updateMany({ where: { doctorId: doctor.id }, data: { isPrimary: false } });
      }
      return tx.doctorChamber.create({ data: { doctorId: doctor.id, ...data, isPrimary: makePrimary } });
    });

    return NextResponse.json({ success: true, chamber }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    }
    console.error('[CHAMBER_CREATE]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed', 500);
  }
}
