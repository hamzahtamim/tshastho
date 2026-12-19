import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { getDoctorContext } from '@/lib/auth/doctor-context';
import { isBookableDoctor } from '@/lib/doctor-seo';

export const dynamic = 'force-dynamic';

// Doctor subscription status, truthfully: there is no plan/payment model
// yet, only the super-admin toggle (SystemSetting
// "doctor_subscription_enforced", see lib/doctor-access). This endpoint
// reports that toggle + KYC state so the subscribe page, nav and profile
// never disagree (KYC verified is NOT a paid subscription, and a
// subscription does not make an unverified doctor bookable).
export async function GET() {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;
  const doctor: any = await getDoctorContext(auth.user!);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);

  let enforced = false;
  try {
    const s = await prisma.systemSetting.findUnique({
      where: { key: 'doctor_subscription_enforced' },
    });
    enforced = s?.value === 'true';
  } catch {
    enforced = false;
  }

  return NextResponse.json({
    success: true,
    subscription: {
      enforced,
      plan: null, // no plan/payment system yet — never invent a price
      active: !enforced, // toggle OFF = full free access for every doctor
    },
    kyc: {
      status: doctor.verificationStatus || 'PENDING',
      bookable: isBookableDoctor(doctor),
    },
  });
}
