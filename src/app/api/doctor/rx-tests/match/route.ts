import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { reportCtx } from '@/lib/doctor/rx-reports';
import { matchTests, splitInvestigations } from '@/lib/rx-test-match';

export async function GET(req: Request) {
  const c = await reportCtx();
  if (c.err) return c.err;
  const sp = new URL(req.url).searchParams;
  const rxId = sp.get('localPrescriptionId');
  const diagnosticId = sp.get('diagnosticId');
  if (!rxId || !diagnosticId) {
    return errorResponse(ErrorCodes.VALIDATION_ERROR, 'localPrescriptionId and diagnosticId required', 400);
  }
  const rx = await prisma.localPrescription.findUnique({
    where: { id: rxId },
    select: { id: true, doctorId: true, investigations: true },
  });
  if (!rx || rx.doctorId !== c.doctor.id) {
    return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Prescription not found', 404);
  }
  const d = await prisma.diagnostic.findFirst({
    where: { id: diagnosticId, user: { status: 'APPROVED' } },
    select: { id: true, centerName: true },
  });
  if (!d) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Center not found', 404);

  const tests = await prisma.diagnosticTest.findMany({
    where: { diagnosticId: d.id, isActive: true },
    select: { id: true, name: true, code: true, price: true },
    orderBy: { name: 'asc' },
    take: 2000,
  });
  const catalog = tests.map((t) => ({ id: t.id, name: t.name, code: t.code, price: Number(t.price) }));
  const rows = matchTests(splitInvestigations(rx.investigations || ''), catalog);
  return NextResponse.json({ success: true, center: { id: d.id, name: d.centerName }, rows, catalog });
}
