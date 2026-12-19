import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { z } from 'zod';
import { getDoctorContext } from '@/lib/auth/doctor-context';

const schema = z.object({
  name: z.string().min(1, 'Naam likhun'),
  organization: z.string().optional(),
  agentType: z.enum(['AGENT', 'HOSPITAL', 'CLINIC', 'DIAGNOSTIC', 'OTHER']).optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  commissionType: z.enum(['PERCENT', 'FIXED']).default('PERCENT'),
  commissionRate: z.coerce.number().finite().min(0).max(10000000).default(0),
});

export async function GET() {
  const auth = await requireRole(['DOCTOR']);
  if (auth.error) return auth.error;
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);
  const [agents, inactiveCount, dueRows, visitRows] = await Promise.all([
    prisma.doctorAgent.findMany({ where: { doctorId: doctor.id, isActive: true }, orderBy: { name: 'asc' } }),
    prisma.doctorAgent.count({ where: { doctorId: doctor.id, isActive: false } }),
    // Agent due: PENDING visit commission (visits/earnings page-er hisab ek-i).
    prisma.doctorVisit.groupBy({
      by: ['agentId'], where: { doctorId: doctor.id, status: 'PENDING', agentId: { not: null } },
      _sum: { commissionAmount: true }, _count: { _all: true },
    }),
    prisma.doctorVisit.groupBy({
      by: ['agentId'], where: { doctorId: doctor.id, agentId: { not: null } }, _count: { _all: true },
    }),
  ]);
  const due = new Map(dueRows.map((r: any) => [r.agentId, { due: Math.round(Number(r._sum.commissionAmount || 0) * 100) / 100, dueCount: r._count._all }]));
  const vc = new Map(visitRows.map((r: any) => [r.agentId, r._count._all]));
  const list = agents.map((a) => ({
    ...a, commissionRate: Number(a.commissionRate),
    commissionDue: due.get(a.id)?.due || 0, dueCount: due.get(a.id)?.dueCount || 0,
    visitCount: vc.get(a.id) || 0,
  }));
  return NextResponse.json({
    success: true,
    agents: list,
    // Count consistency: total = active + inactive (removed agent lukano, kintu count-e ache).
    counts: { active: list.length, inactive: inactiveCount, total: list.length + inactiveCount },
    totalDue: Math.round(list.reduce((x, a) => x + a.commissionDue, 0) * 100) / 100,
  });
}

export async function POST(req: Request) {
  const auth = await requireRole(['DOCTOR']);
  if (auth.error) return auth.error;
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);
  try {
    const data = schema.parse(await req.json());
    if (data.phone && !/^[+0-9][0-9\s-]{6,17}$/.test(data.phone.trim())) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Valid phone number din', 400);
    }
    if (data.commissionType === 'PERCENT' && data.commissionRate > 100) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Percent 100-er beshi hote pare na', 400);
    }
    const agent = await prisma.doctorAgent.create({
      data: {
        doctorId: doctor.id,
        name: data.name.trim(),
        organization: data.organization?.trim() || null,
        agentType: data.agentType || 'AGENT',
        phone: data.phone?.trim() || null,
        address: data.address?.trim() || null,
        commissionType: data.commissionType,
        commissionRate: data.commissionRate,
      },
    });
    return NextResponse.json({ success: true, agent: { ...agent, commissionRate: Number(agent.commissionRate) } });
  } catch (error) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed', 500);
  }
}
