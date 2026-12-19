import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { HISTORY_ROLES } from '@/lib/hospital-insights';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: HISTORY_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;

  const q = (new URL(req.url).searchParams.get('q') || '').trim();
  const recent = q.length < 3;

  const all = await prisma.hospitalBranch.findMany({
    where: { hospitalId: id, deletedAt: null },
    select: { id: true, name: true },
  });
  const branches = all.filter((b) => canAccessBranch(member, b.id));
  const bname = new Map(branches.map((b) => [b.id, b.name]));
  const scope = { hospitalId: id, branchId: { in: branches.map((b) => b.id) } };
  const ci = { contains: q, mode: 'insensitive' as const };

  const [visits, invoices, admissions] = await Promise.all([
    prisma.hospitalAppointment.findMany({
      where: {
        ...scope,
        ...(recent ? {} : { OR: [
          { appointment: { walkInName: ci } },
          { appointment: { walkInPhone: { contains: q } } },
          { appointment: { patient: { name: ci } } },
          { appointment: { patient: { phone: { contains: q } } } },
        ] }),
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: {
        id: true,
        queueDate: true,
        tokenNo: true,
        queueStatus: true,
        doctorId: true,
        branchId: true,
        appointment: { select: { walkInName: true, walkInPhone: true, patient: { select: { name: true, phone: true } } } },
      },
    }),
    prisma.hospitalInvoice.findMany({
      where: { ...scope, ...(recent ? {} : { OR: [{ patientName: ci }, { patientPhone: { contains: q } }, { invoiceNo: ci }] }) },
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: { id: true, invoiceNo: true, patientName: true, patientPhone: true, total: true, paidAmount: true, status: true, createdAt: true, branchId: true },
    }),
    prisma.hospitalAdmission.findMany({
      where: { ...scope, ...(recent ? {} : { OR: [{ patientName: ci }, { patientPhone: { contains: q } }] }) },
      orderBy: { admittedAt: 'desc' },
      take: 30,
      select: {
        id: true,
        patientName: true,
        patientPhone: true,
        admittedAt: true,
        dischargedAt: true,
        status: true,
        diagnosis: true,
        branchId: true,
        bed: { select: { bedNo: true, ward: { select: { name: true } } } },
      },
    }),
  ]);

  const docIds = Array.from(new Set(visits.map((v) => v.doctorId)));
  const docs = await prisma.doctor.findMany({ where: { id: { in: docIds } }, select: { id: true, user: { select: { name: true } } } });
  const dname = new Map(docs.map((d) => [d.id, d.user?.name ?? 'Doctor']));

  const entries = [
    ...visits.map((v) => ({
      type: 'VISIT' as const,
      id: v.id,
      at: new Date(`${v.queueDate}T00:00:00+06:00`).toISOString(),
      patient: v.appointment.patient?.name ?? v.appointment.walkInName ?? 'Patient',
      phone: v.appointment.patient?.phone ?? v.appointment.walkInPhone ?? null,
      title: `OPD visit - token #${v.tokenNo} (${v.queueStatus})`,
      detail: `Dr. ${dname.get(v.doctorId) ?? ''}`.trim(),
      branch: bname.get(v.branchId) ?? '',
    })),
    ...invoices.map((i) => ({
      type: 'BILL' as const,
      id: i.id,
      at: i.createdAt.toISOString(),
      patient: i.patientName,
      phone: i.patientPhone,
      title: `Invoice ${i.invoiceNo} (${i.status})`,
      detail: `Total ${Number(i.total)} - Paid ${Number(i.paidAmount)}`,
      branch: bname.get(i.branchId) ?? '',
    })),
    ...admissions.map((a) => ({
      type: 'ADMISSION' as const,
      id: a.id,
      at: a.admittedAt.toISOString(),
      patient: a.patientName,
      phone: a.patientPhone,
      title: `Admitted - ${a.bed.ward.name}/${a.bed.bedNo} (${a.status})`,
      detail: [a.diagnosis, a.dischargedAt ? `Discharged ${a.dischargedAt.toISOString().slice(0, 10)}` : null].filter(Boolean).join(' - '),
      branch: bname.get(a.branchId) ?? '',
    })),
  ].sort((x, y) => (x.at < y.at ? 1 : -1));

  await logHospitalAudit({
    hospitalId: id,
    userId: user.id,
    action: 'PATIENT_HISTORY_SEARCH',
    resource: 'Patient',
    ipAddress: getClientIp(req),
    details: { queryLength: q.length, results: entries.length, recent },
  });
  return NextResponse.json({ entries });
}
