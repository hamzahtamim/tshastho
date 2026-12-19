import { dhakaDayStart, dhakaDayEnd, dhakaDateKey, zonedToUtc } from '@/lib/doctor/tz';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { z } from 'zod';
import { getDoctorContext } from '@/lib/auth/doctor-context';

async function getDoctor(user: any) {
  return await getDoctorContext(user);
}

const schema = z.object({
  chamberId: z.string().optional(),
  localPatientId: z.string().optional(),
  patientName: z.string().trim().max(120).optional(),
  amount: z.coerce.number().finite().positive().max(10000000),
  method: z.enum(['CASH', 'BKASH', 'NAGAD', 'ROCKET', 'CARD', 'BANK']).default('CASH'),
  serviceType: z.enum(['CONSULTATION', 'PROCEDURE', 'FOLLOW_UP', 'REPORT_REVIEW', 'OTHER']).optional(),
  description: z.string().trim().max(500).optional(),
  earningDate: z.string().optional(),
});
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const validDateKey = (k: string) => DATE_RE.test(k) && !isNaN(Date.parse(k + 'T00:00:00Z')) && new Date(k + 'T00:00:00Z').toISOString().slice(0, 10) === k;

export async function GET(req: Request) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const doctor = await getDoctor(user);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);

  const url = new URL(req.url);
  const from = url.searchParams.get('from');
  const to = url.searchParams.get('to');
  const chamberId = url.searchParams.get('chamberId');
  const limitRaw = Number(url.searchParams.get('limit') || 200);
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.trunc(limitRaw), 1), 1000) : 200;
  // from/to = Dhaka date key (YYYY-MM-DD); purono ISO datetime ele date ongsho neya hoy.
  const fromKey = from ? from.slice(0, 10) : null;
  const toKey = to ? to.slice(0, 10) : null;
  if ((fromKey && !validDateKey(fromKey)) || (toKey && !validDateKey(toKey)) || (fromKey && toKey && fromKey > toKey)) {
    return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Invalid date range (YYYY-MM-DD)', 400);
  }

  const where: any = { doctorId: doctor.id, status: 'RECORDED' };
  if (fromKey || toKey) {
    where.earningDate = {};
    if (fromKey) where.earningDate.gte = dhakaDayStart(fromKey);
    if (toKey) where.earningDate.lte = dhakaDayEnd(toKey);
  }
  if (chamberId) where.chamberId = chamberId;

  const [earnings, summary] = await Promise.all([
    prisma.walkInEarning.findMany({
      where,
      orderBy: { earningDate: 'desc' },
      take: limit,
      include: {
        chamber: { select: { id: true, name: true } },
        localPatient: { select: { id: true, name: true } },
      },
    }),
    prisma.walkInEarning.aggregate({
      where,
      _sum: { amount: true },
      _count: { _all: true },
    }),
  ]);

  return NextResponse.json({
    success: true,
    earnings,
    summary: {
      total: Math.round(Number(summary._sum.amount || 0) * 100) / 100,
      count: summary._count._all,
      shown: earnings.length,
      truncated: summary._count._all > earnings.length,
    },
  });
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
    if (Math.round(data.amount * 100) / 100 !== data.amount) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Amount-e 2 decimal-er beshi hobe na', 400);
    }
    // Chamber / local patient nijer kina check (age onno doctor-er id-o cholto).
    if (data.chamberId) {
      const ch = await prisma.doctorChamber.findUnique({ where: { id: data.chamberId }, select: { doctorId: true } });
      if (!ch || ch.doctorId !== doctor.id) return errorResponse(ErrorCodes.FORBIDDEN, 'Chamber not yours', 403);
    }
    if (data.localPatientId) {
      const lp = await prisma.localPatient.findUnique({ where: { id: data.localPatientId }, select: { doctorId: true } });
      if (!lp || lp.doctorId !== doctor.id) return errorResponse(ErrorCodes.FORBIDDEN, 'Patient not yours', 403);
    }
    let earningDate = new Date();
    if (data.earningDate) {
      const key = data.earningDate.slice(0, 10);
      if (!validDateKey(key)) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Invalid earningDate', 400);
      if (key > dhakaDateKey(new Date())) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Bhabishyot tarikh-e earning record hobe na', 400);
      // Date-only hole Dhaka dupur dhora hoy jate din ulta-palta na hoy.
      earningDate = data.earningDate.length <= 10 ? zonedToUtc(key, '12:00') : new Date(data.earningDate);
      if (isNaN(earningDate.getTime())) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Invalid earningDate', 400);
    }

    const earning = await prisma.walkInEarning.create({
      data: {
        doctorId: doctor.id,
        chamberId: data.chamberId || null,
        localPatientId: data.localPatientId || null,
        patientName: data.patientName || null,
        amount: data.amount,
        method: data.method,
        serviceType: data.serviceType || null,
        description: data.description || null,
        earningDate,
      },
    });

    return NextResponse.json({ success: true, earning }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    }
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed', 500);
  }
}

export async function DELETE(req: Request) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const doctor = await getDoctor(user);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);

  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  if (!id) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Missing id', 400);

  const earning = await prisma.walkInEarning.findUnique({ where: { id } });
  if (!earning || earning.doctorId !== doctor.id) {
    return errorResponse(ErrorCodes.FORBIDDEN, 'Not yours', 403);
  }

  if (earning.status === 'VOIDED') return NextResponse.json({ success: true, alreadyVoided: true });
  await prisma.walkInEarning.update({
    where: { id },
    data: { status: 'VOIDED', voidedAt: new Date() },
  });

  return NextResponse.json({ success: true });
}
