import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { getDoctorContext } from '@/lib/auth/doctor-context';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

// Doctor-er nijer reviews — age shudhu public /api/doctors/[id]/reviews
// chhilo, doctor panel theke alada kore dekha/report kora jeto na.
// GET: summary (public review thekei hisab — fake rating na) + list.
// PATCH: bhul/apottikor review admin-ke report (isReported) — doctor
// nije review muchte/lukate pare na, sheta admin-er kaj.

export async function GET(req: Request) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);

  const url = new URL(req.url);
  const star = Number(url.searchParams.get('star') || 0);
  const q = (url.searchParams.get('q') || '').trim();

  const [reviews, agg, dist] = await Promise.all([
    prisma.doctorReview.findMany({
      where: {
        doctorId: doctor.id,
        ...(star >= 1 && star <= 5 ? { rating: star } : {}),
        ...(q ? { OR: [{ comment: { contains: q, mode: 'insensitive' as const } }, { patient: { name: { contains: q, mode: 'insensitive' as const } } }] } : {}),
      },
      include: { patient: { select: { name: true, avatarUrl: true } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    }),
    prisma.doctorReview.aggregate({
      where: { doctorId: doctor.id, isPublic: true },
      _avg: { rating: true },
      _count: { rating: true },
    }),
    prisma.doctorReview.groupBy({
      by: ['rating'],
      where: { doctorId: doctor.id, isPublic: true },
      _count: { rating: true },
    }),
  ]);

  const distribution = [5, 4, 3, 2, 1].map((r) => ({
    star: r,
    count: dist.find((d) => d.rating === r)?._count.rating || 0,
  }));

  return NextResponse.json({
    success: true,
    reviews,
    summary: {
      average: agg._avg.rating ? Math.round(agg._avg.rating * 10) / 10 : 0,
      total: agg._count.rating || 0,
      distribution,
      // Profile-e save kora maner shathe miliye dekha jay (drift hole bujha jabe)
      storedAverage: Number((doctor as any).averageRating || 0),
      storedTotal: Number((doctor as any).totalReviews || 0),
    },
  });
}

const reportSchema = z.object({
  reviewId: z.string().min(1),
  reason: z.string().trim().min(3).max(300),
});

export async function PATCH(req: Request) {
  const auth = await requireRole(['DOCTOR']);
  if (auth.error) return auth.error;
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);
  try {
    const data = reportSchema.parse(await req.json());
    const review = await prisma.doctorReview.findUnique({ where: { id: data.reviewId } });
    if (!review || review.doctorId !== doctor.id) {
      return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Review not found', 404);
    }
    if (review.isReported) {
      return errorResponse(ErrorCodes.CONFLICT, 'Ei review agei report kora hoyeche. Admin dekhche.', 409);
    }
    const updated = await prisma.doctorReview.update({
      where: { id: data.reviewId },
      data: { isReported: true, reportReason: data.reason },
    });
    return NextResponse.json({ success: true, review: updated });
  } catch (error) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    console.error('[DOCTOR_REVIEW_REPORT]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed', 500);
  }
}
