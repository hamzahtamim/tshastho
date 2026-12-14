import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { reportCtx } from '@/lib/doctor/rx-reports';
import { dhakaDate } from '@/lib/diagnostic/hr';

const Body = z.object({
  localPrescriptionId: z.string().min(1),
  diagnosticId: z.string().min(1),
  branchId: z.string().optional(),
  testIds: z.array(z.string()).min(1).max(50),
  unmatched: z.array(z.string().max(120)).max(50).default([]),
  phone: z.string().optional(),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  preferredSlot: z.enum(['MORNING', 'NOON', 'EVENING']).optional(),
  consent: z.literal(true),
  consentNote: z.string().trim().max(300).optional(),
});

function normPhone(p: string) {
  const d = p.replace(/[^\d]/g, '');
  const n = d.startsWith('880') ? d.slice(2) : d;
  return /^01[3-9]\d{8}$/.test(n) ? n : null;
}

export async function GET(req: Request) {
  const c = await reportCtx();
  if (c.err) return c.err;
  const rxId = new URL(req.url).searchParams.get('localPrescriptionId');
  if (!rxId) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'localPrescriptionId required', 400);
  const requests = await prisma.rxTestRequest.findMany({
    where: { doctorId: c.doctor.id, localPrescriptionId: rxId },
    orderBy: { createdAt: 'desc' },
    select: { id: true, diagnosticName: true, tests: true, unmatched: true, status: true, createdAt: true, bookingId: true },
  });
  return NextResponse.json({ success: true, requests });
}

export async function POST(req: Request) {
  const c = await reportCtx();
  if (c.err) return c.err;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) {
    return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Test, tarikh ar rogi-r sommoti dorkar', 400);
  }
  const b = p.data;

  const rx = await prisma.localPrescription.findUnique({
    where: { id: b.localPrescriptionId },
    select: {
      id: true, doctorId: true, prescriptionNo: true,
      localPatient: { select: { name: true, phone: true, age: true, gender: true, address: true } },
    },
  });
  if (!rx || rx.doctorId !== c.doctor.id) {
    return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Prescription not found', 404);
  }
  const lp = rx.localPatient;

  const phone = normPhone(b.phone || lp.phone || '');
  if (!phone) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Valid mobile number din (01XXXXXXXXX)', 400);

  const today = dhakaDate();
  const max = dhakaDate(new Date(Date.now() + 30 * 86400000));
  if (b.preferredDate < today || b.preferredDate > max) {
    return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Tarikh aj theke 30 diner moddhe hote hobe', 400);
  }

  const d = await prisma.diagnostic.findFirst({
    where: { id: b.diagnosticId, user: { status: 'APPROVED' } },
    select: { id: true, centerName: true },
  });
  if (!d) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Center not found', 404);

  let branchId: string | null = null;
  if (b.branchId) {
    const br = await prisma.diagnosticBranch.findFirst({
      where: { id: b.branchId, diagnosticId: d.id, isActive: true },
      select: { id: true },
    });
    if (!br) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Branch not found', 400);
    branchId = br.id;
  }

  const ids = Array.from(new Set(b.testIds));
  const tests = await prisma.diagnosticTest.findMany({
    where: { id: { in: ids }, diagnosticId: d.id, isActive: true },
    select: { id: true, name: true, price: true },
  });
  if (tests.length !== ids.length) {
    return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Kichu test ei center-e paoa jayni', 400);
  }

  const dup = await prisma.rxTestRequest.findFirst({
    where: { localPrescriptionId: rx.id, diagnosticId: d.id, status: 'REQUESTED' },
    select: { id: true },
  });
  if (dup) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Ei center-e ei Rx-er request age-i pathano hoyeche', 409);

  const items = tests.map((t) => ({ type: 'TEST', id: t.id, name: t.name, price: Number(t.price) }));
  const total = items.reduce((a, i) => a + i.price, 0);
  const g = String(lp.gender || '').toUpperCase();
  const gender = ['MALE', 'FEMALE', 'OTHER'].includes(g) ? g : null;
  const docName = String(c.user?.name || c.doctor?.name || '').trim();
  const note = ('Rx ' + rx.prescriptionNo + (docName ? ' | Dr. ' + docName : '')).slice(0, 500);
  const ymd = today.replace(/-/g, '').slice(2);

  for (let i = 0; i < 5; i++) {
    const bookingNo = 'BK-' + ymd + '-' + String(Math.floor(1000 + Math.random() * 9000));
    try {
      const out = await prisma.$transaction(async (tx) => {
        const bk = await tx.diagnosticBooking.create({
          data: {
            diagnosticId: d.id, branchId, bookingNo, userId: null,
            name: lp.name, phone, age: lp.age ?? null, gender: gender as any,
            address: null, homeCollection: false,
            preferredDate: b.preferredDate, preferredSlot: b.preferredSlot ?? null,
            note, items: items as any, total,
          },
          select: { id: true, bookingNo: true },
        });
        const rq = await tx.rxTestRequest.create({
          data: {
            doctorId: c.doctor.id, localPrescriptionId: rx.id,
            diagnosticId: d.id, diagnosticName: d.centerName,
            bookingId: bk.id, patientName: lp.name, patientPhone: phone,
            tests: items as any, unmatched: b.unmatched as any,
            consentAt: new Date(), consentNote: b.consentNote ?? null,
            status: 'REQUESTED', createdById: c.user.id,
          },
          select: { id: true },
        });
        return { bk, rq };
      });
      return NextResponse.json(
        { success: true, requestId: out.rq.id, booking: { id: out.bk.id, bookingNo: out.bk.bookingNo, total } },
        { status: 201 },
      );
    } catch (e: any) {
      if (e?.code !== 'P2002') {
        console.error('[RX_TEST_REQUEST]', e?.message);
        return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Request save hoyni', 500);
      }
    }
  }
  return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Abar try korun', 500);
}
