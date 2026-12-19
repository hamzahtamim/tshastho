import { checkPlanLimit } from '@/lib/hospital-subscription';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { rateLimit } from '@/lib/rate-limit';
import {
  canAccessBranch,
  getClientIp,
  logHospitalAudit,
  requireHospitalAccess,
} from '@/lib/hospital-access';

const FULL_ACCESS = ['OWNER', 'ADMIN'];

const bodySchema = z.object({
  licenseNumber: z.string().trim().min(2).max(100),
  branchId: z.string().trim().min(1),
  department: z.string().trim().max(100).optional(),
  designation: z.string().trim().max(100).optional(),
});

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id);
  if (access.error) return access.error;
  const { member } = access;

  const limited = !FULL_ACCESS.includes(member.role);

  const [branches, doctors] = await Promise.all([
    prisma.hospitalBranch.findMany({
      where: { hospitalId: id, deletedAt: null, isActive: true, ...(limited ? { id: { in: member.branchIds } } : {}) },
      orderBy: [{ isMain: 'desc' }, { name: 'asc' }],
      select: { id: true, name: true, city: true },
    }),
    prisma.hospitalDoctor.findMany({
      where: { hospitalId: id, status: { not: 'REMOVED' }, ...(limited ? { branchId: { in: member.branchIds } } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        status: true,
        department: true,
        designation: true,
        createdAt: true,
        branch: { select: { id: true, name: true } },
        doctor: { select: { id: true, specialty: true, consultationFee: true, user: { select: { name: true } } } },
      },
    }),
  ]);

  const deptRows = await prisma.hospitalDepartment.findMany({ where: { branchId: { in: branches.map((b) => b.id) }, isActive: true }, select: { name: true }, orderBy: { name: 'asc' } }).catch(()=>[] as any[]);
  return NextResponse.json({ role: member.role, branches, doctors, departments: Array.from(new Set((deptRows as any[]).map((d)=>d.name))) });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: ['OWNER', 'ADMIN', 'BRANCH_MANAGER'] });
  if (access.error) return access.error;
  const { user, member } = access;

  const limit = rateLimit(`hospital-doctor:${user.id}`);
  if (!limit.success) {
    return NextResponse.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 });
  }

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : 'Invalid JSON';
    return NextResponse.json({ error: `Invalid request: ${msg}` }, { status: 400 });
  }

  const branch = await prisma.hospitalBranch.findFirst({
    where: { id: body.branchId, hospitalId: id, deletedAt: null, isActive: true },
    select: { id: true },
  });
  if (!branch || !canAccessBranch(member, branch.id)) {
    return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
  }

  const matches = await prisma.doctor.findMany({
    where: { licenseNumber: { equals: body.licenseNumber, mode: 'insensitive' }, user: { status: 'APPROVED' } },
    select: { id: true, user: { select: { name: true } } },
    take: 2,
  });
  if (matches.length === 0) {
    return NextResponse.json({ error: 'No verified doctor found with this license number' }, { status: 404 });
  }
  if (matches.length > 1) {
    return NextResponse.json(
      { error: 'More than one doctor matches this license number. Please contact Tshastho support.' },
      { status: 409 }
    );
  }
  const doctor = matches[0];

  const existing = await prisma.hospitalDoctor.findUnique({
    where: { branchId_doctorId: { branchId: branch.id, doctorId: doctor.id } },
    select: { id: true, status: true },
  });
  if (existing && (existing.status === 'ACTIVE' || existing.status === 'PENDING')) {
    return NextResponse.json(
      { error: existing.status === 'ACTIVE' ? 'Doctor is already linked to this branch' : 'A request is already pending' },
      { status: 409 }
    );
  }

  const planMsg = await checkPlanLimit(id, 'doctors');
  if (planMsg) return NextResponse.json({ error: planMsg }, { status: 403 });

  const data = {
    department: body.department || null,
    designation: body.designation || null,
    status: 'PENDING' as const,
    requestedById: user.id,
    respondedAt: null,
  };

  const link = existing
    ? await prisma.hospitalDoctor.update({ where: { id: existing.id }, data })
    : await prisma.hospitalDoctor.create({
        data: { ...data, hospitalId: id, branchId: branch.id, doctorId: doctor.id },
      });

  await logHospitalAudit({
    hospitalId: id,
    branchId: branch.id,
    userId: user.id,
    action: 'HOSPITAL_DOCTOR_REQUESTED',
    resource: 'HospitalDoctor',
    resourceId: link.id,
    ipAddress: getClientIp(req),
    details: { doctorId: doctor.id },
  });

  return NextResponse.json(
    { success: true, linkId: link.id, doctorName: doctor.user?.name ?? 'Doctor', status: 'PENDING' },
    { status: 201 }
  );
}
