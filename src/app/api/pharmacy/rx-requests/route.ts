import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';

async function getPharmacyId(user: any) {
  if (user.role === 'PHARMACY_OWNER') {
    const p = await prisma.pharmacy.findFirst({ where: { userId: user.id } });
    return p?.id || null;
  }
  return user.parentPharmacyId;
}

export async function GET(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const pharmacyId = await getPharmacyId(user);
  if (!pharmacyId) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Pharmacy not found', 404);

  const url = new URL(req.url);
  const status = url.searchParams.get('status');

  const where: any = { pharmacyId };
  if (status) where.status = status;

  const requests = await prisma.rxPharmacyRequest.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: {
      patient: { select: { id: true, name: true, email: true, phone: true } },
      prescription: {
        include: {
          items: true,
        },
      },
      localPrescription: true,
      order: { select: { id: true, orderNumber: true } },
    },
  });

  // Unify with Rx Verify: pending prescriptions with no request row still
  // belong in this queue (same 3 pending everywhere, not 0 here / 3 there).
  let merged: any[] = requests as any[];
  if (!status || status === 'PENDING') {
    const linked = new Set(merged.map((x: any) => x.prescriptionId).filter(Boolean));
    const pending = await prisma.prescription.findMany({
      where: { status: 'PENDING' as any }, orderBy: { createdAt: 'desc' }, take: 100,
      include: { items: true, patient: { select: { id: true, name: true, email: true, phone: true } } },
    }).catch(() => []);
    const extra = (pending as any[]).filter((rx) => !linked.has(rx.id)).map((rx) => ({
      id: `rx-${rx.id}`, prescriptionId: rx.id, requestNumber: `RX-${String(rx.id).slice(-6).toUpperCase()}`,
      status: 'PENDING', createdAt: rx.createdAt, patient: rx.patient, prescription: rx,
      localPrescription: null, order: null, source: 'PRESCRIPTION', verifyHref: '/pharmacy/prescriptions',
    }));
    merged = [...extra, ...merged].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  return NextResponse.json({ success: true, requests: merged, pendingCount: merged.filter((x) => x.status === 'PENDING').length });
}
