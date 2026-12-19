export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { getDoctorContext } from '@/lib/auth/doctor-context';

async function mine(id: string) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN']);
  if (auth.error) return { err: auth.error };
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return { err: NextResponse.json({ error: 'Doctor not found' }, { status: 404 }) };
  const method = await prisma.payoutMethod.findUnique({ where: { id } });
  if (!method || method.doctorId !== doctor.id) {
    return { err: NextResponse.json({ error: 'Not found or forbidden' }, { status: 404 }) };
  }
  return { doctor, method };
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { doctor, method, err } = await mine(id);
  if (err) return err;
  // In-flight payout ei method-e thakle delete hobe na (taka kothay jabe hariye jeto).
  const inFlight = await prisma.doctorPayout.count({
    where: { payoutMethodId: id, status: { in: ['REQUESTED', 'APPROVED', 'PROCESSING'] } },
  });
  if (inFlight > 0) {
    return NextResponse.json({ error: 'Ei method-e choloman payout ache — shesh hole delete kora jabe' }, { status: 409 });
  }
  await prisma.$transaction(async (tx: any) => {
    await tx.payoutMethod.delete({ where: { id } });
    if (method!.isDefault) {
      const next = await tx.payoutMethod.findFirst({ where: { doctorId: doctor!.id }, orderBy: { createdAt: 'asc' } });
      if (next) await tx.payoutMethod.update({ where: { id: next.id }, data: { isDefault: true } });
    }
  });
  return NextResponse.json({ success: true });
}

export async function PUT(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { doctor, err } = await mine(id);
  if (err) return err;
  // Age id bhul holeo shob default muche jeto; ekhon age check, tarpor transaction.
  await prisma.$transaction(async (tx: any) => {
    await tx.payoutMethod.updateMany({ where: { doctorId: doctor!.id }, data: { isDefault: false } });
    await tx.payoutMethod.update({ where: { id }, data: { isDefault: true } });
  });
  return NextResponse.json({ success: true, updated: true });
}
