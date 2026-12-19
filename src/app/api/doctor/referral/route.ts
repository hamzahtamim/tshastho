export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { getDoctorContext } from '@/lib/auth/doctor-context';

// My Referral Program (code + commission). Page age /api/referrals daktto,
// jeta collected code-e chhilo na. Hisab usage row theke (total* field
// stale hote pare): earned = shob usage, paid = PAID, pending = baki.
// DoctorReferral.doctorId holo User.id (Doctor.id na).

const r2 = (n: number) => Math.round(n * 100) / 100;

export async function GET() {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);
  if (!doctor.userId) return NextResponse.json({ success: true, referral: null });

  const ref = await prisma.doctorReferral.findFirst({
    where: { doctorId: doctor.userId },
    include: { usages: { orderBy: { createdAt: 'desc' }, take: 1000 } },
  });
  if (!ref) return NextResponse.json({ success: true, referral: null });

  const usages = ref.usages.map((u: any) => ({
    id: u.id, orderAmount: Number(u.orderAmount), commissionAmount: Number(u.commissionAmount),
    status: u.status, paidAt: u.paidAt, createdAt: u.createdAt,
  }));
  const sum = (arr: any[], k: string) => r2(arr.reduce((a, u) => a + u[k], 0));
  return NextResponse.json({
    success: true,
    referral: {
      code: ref.code, isActive: ref.isActive,
      commissionRate: Number(ref.commissionRate),
      totalReferrals: usages.length,
      totalSales: sum(usages, 'orderAmount'),
      totalEarned: sum(usages, 'commissionAmount'),
      totalPaid: sum(usages.filter((u) => u.status === 'PAID'), 'commissionAmount'),
      totalPending: sum(usages.filter((u) => u.status !== 'PAID'), 'commissionAmount'),
      usages,
    },
  });
}
