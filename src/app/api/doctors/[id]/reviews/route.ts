import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/user';

export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = await params;
    const doctorId = resolvedParams.id;

    const reviews = await prisma.doctorReview.findMany({
      where: { doctorId, isPublic: true },
      include: { patient: { select: { name: true, avatarUrl: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    return NextResponse.json({ success: true, reviews });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch reviews' }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const resolvedParams = await params;
    const doctorId = resolvedParams.id;
    const { rating, comment } = await req.json();

    // Directory (unclaimed/pending) listings cannot collect reviews:
    // the doctor has not claimed the profile, so a rating would be
    // attached to someone who never joined. Hide in UI + enforce here.
    const doctor = await prisma.doctor.findUnique({
      where: { id: doctorId },
      select: { claimStatus: true, userId: true, verificationStatus: true },
    });
    if (!doctor) return NextResponse.json({ error: 'Doctor not found' }, { status: 404 });
    // Reviews only for publicly bookable doctors (claimed + KYC VERIFIED),
    // same rule as booking/fees/slots.
    if (doctor.claimStatus !== 'CLAIMED' || !doctor.userId || doctor.verificationStatus !== 'VERIFIED') {
      return NextResponse.json(
        { error: 'এই ডাক্তারের প্রোফাইল যাচাই সম্পন্ন হয়নি, তাই এখন রিভিউ দেওয়া যাবে না। This doctor is not verified yet, so reviews are disabled.' },
        { status: 403 }
      );
    }

    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 });
    }

    // Check if already reviewed
    const existing = await prisma.doctorReview.findUnique({
      where: { doctorId_patientId: { doctorId, patientId: user.id } }
    });
    if (existing) {
      return NextResponse.json({ error: 'You have already reviewed this doctor.' }, { status: 400 });
    }

    // Create review and update doctor stats in a transaction
    const newReview = await prisma.$transaction(async (tx) => {
      const review = await tx.doctorReview.create({
        data: { doctorId, patientId: user.id, rating: Number(rating), comment }
      });

      // Calculate new average
      const aggregate = await tx.doctorReview.aggregate({
        where: { doctorId, isPublic: true },
        _avg: { rating: true },
        _count: { rating: true }
      });

      await tx.doctor.update({
        where: { id: doctorId },
        data: {
          averageRating: aggregate._avg.rating || 0,
          totalReviews: aggregate._count.rating || 0
        }
      });

      return review;
    });

    return NextResponse.json({ success: true, review: newReview });
  } catch (error) {
    console.error('[POST_REVIEW]', error);
    return NextResponse.json({ error: 'Failed to submit review' }, { status: 500 });
  }
}
