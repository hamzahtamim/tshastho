import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAvailableSlots } from '@/lib/doctor/schedule';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { isBookableDoctor } from '@/lib/doctor-seo';

// Copied from doctor-premium + KYC patch: slots exist only for publicly
// bookable doctors (claimed + verificationStatus VERIFIED). A pending or
// REJECTED doctor returns an empty list with bookable:false instead of
// bookable-looking slots the booking API would then refuse.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(req.url);
  const date = url.searchParams.get('date');

  if (!date) {
    return errorResponse(ErrorCodes.VALIDATION_ERROR, 'date query required (YYYY-MM-DD)', 400);
  }

  try {
    const doctor = await prisma.doctor.findUnique({
      where: { id },
      select: { claimStatus: true, userId: true, verificationStatus: true },
    });
    if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);
    if (!isBookableDoctor(doctor)) {
      return NextResponse.json({ success: true, slots: [], date, bookable: false });
    }
    const slots = await getAvailableSlots(id, date);
    return NextResponse.json({ success: true, slots, date, bookable: true });
  } catch (error: any) {
    console.error('[SLOTS]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, error.message || 'Failed to get slots', 500);
  }
}
