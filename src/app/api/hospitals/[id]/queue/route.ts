import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, requireHospitalAccess, type HospitalRole } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';

const QUEUE_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'RECEPTIONIST', 'DOCTOR', 'NURSE'];

function dhakaToday() {
  return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: QUEUE_ROLES });
  if (access.error) return access.error;
  const { member } = access;

  const all = await prisma.hospitalBranch.findMany({
    where: { hospitalId: id, deletedAt: null, isActive: true },
    orderBy: [{ isMain: 'desc' }, { name: 'asc' }],
    select: { id: true, name: true, city: true },
  });
  const branches = all.filter((b) => canAccessBranch(member, b.id));

  const url = new URL(req.url);
  const branchId = url.searchParams.get('branchId');
  const dp = url.searchParams.get('date');
  const date = dp && /^\d{4}-\d{2}-\d{2}$/.test(dp) ? dp : dhakaToday();
  const fromP = url.searchParams.get('from'); const toP = url.searchParams.get('to');
  const from = fromP && /^\d{4}-\d{2}-\d{2}$/.test(fromP) ? fromP : date;
  const to = toP && /^\d{4}-\d{2}-\d{2}$/.test(toP) ? toP : from;
  if (branchId && !branches.some((b) => b.id === branchId)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
  const branchIds = branchId ? [branchId] : branches.map((b) => b.id);
  const rows = await prisma.hospitalAppointment.findMany({
    where: { hospitalId: id, branchId: { in: branchIds }, queueDate: { gte: from, lte: to } },
    orderBy: [{ queueDate: 'asc' }, { doctorId: 'asc' }, { tokenNo: 'asc' }],
    take: 1000,
    select: {
      id: true,
      branchId: true,
      queueDate: true,
      doctorId: true,
      appointmentId: true,
      tokenNo: true,
      queueStatus: true,
      calledAt: true,
      completedAt: true,
      appointment: { select: { time: true, status: true, walkInName: true, patientId: true, patient: { select: { name: true } } } },
    },
  });

  const docIds = Array.from(new Set(rows.map((r) => r.doctorId)));
  const docs = await prisma.doctor.findMany({
    where: { id: { in: docIds } },
    select: { id: true, specialty: true, consultationFee: true, user: { select: { name: true } } },
  });
  const dmap = new Map(docs.map((d) => [d.id, d]));

  const items = rows.map((r) => ({
    id: r.id,
    tokenNo: r.tokenNo,
    queueStatus: r.queueStatus,
    time: r.appointment.time,
    patientName: r.appointment.patient?.name ?? r.appointment.walkInName ?? 'Patient',
    walkIn: !r.appointment.patient,
    cancelled: ['CANCELLED', 'NO_SHOW'].includes(String(r.appointment.status)),
    status: String(r.appointment.status),
    date: r.queueDate,
    branchId: r.branchId,
    branchName: branches.find((b) => b.id === r.branchId)?.name ?? '',
    doctorId: r.doctorId,
    appointmentId: r.appointmentId,
    patientId: r.appointment.patientId ?? null,
    doctorName: dmap.get(r.doctorId)?.user?.name ?? 'Doctor',
    specialty: dmap.get(r.doctorId)?.specialty ?? '',
    fee: Number(dmap.get(r.doctorId)?.consultationFee ?? 0),
  }));

  return NextResponse.json({ branches, items, date });
}
