import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { z } from 'zod';
import { getDoctorContext } from '@/lib/auth/doctor-context';
import { dhakaDayStart, dhakaDateKey, zonedToUtc } from '@/lib/doctor/tz';

const schema = z.object({
  agentId: z.string().optional(),
  visitDate: z.string().optional(),
  patientName: z.string().optional(),
  agentName: z.string().optional(),
  organization: z.string().optional(),
  visitFee: z.coerce.number().finite().min(0).max(10000000),
  commissionType: z.enum(['PERCENT', 'FIXED']).optional(),
  commissionRate: z.coerce.number().finite().min(0).max(10000000).optional(),
  note: z.string().optional(),
});

const bulkSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(500),
  status: z.enum(['PENDING', 'PAID']),
});

const round2 = (n: number) => Math.round(n * 100) / 100;

export async function GET(req: Request) {
  const auth = await requireRole(['DOCTOR']);
  if (auth.error) return auth.error;
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);

  const month = new URL(req.url).searchParams.get('month') || '';
  const where: any = { doctorId: doctor.id };
  if (month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Invalid month (YYYY-MM)', 400);
  }
  if (month) {
    // Dhaka masher shuru/shesh (server UTC diye age 6 ghonta edik-odik hoto).
    const [y, m] = month.split('-').map(Number);
    const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
    where.visitDate = { gte: dhakaDayStart(month + '-01'), lt: dhakaDayStart(next) };
  }
  const rows = await prisma.doctorVisit.findMany({ where, orderBy: { visitDate: 'desc' }, take: 5000 });
  const visits = rows.map((v) => ({
    ...v,
    visitFee: Number(v.visitFee),
    commissionRate: Number(v.commissionRate),
    commissionAmount: Number(v.commissionAmount),
    netIncome: Number(v.netIncome),
  }));

  const summary = { count: visits.length, totalFee: 0, totalCommission: 0, totalNet: 0, pendingCommission: 0 };
  const byAgent: Record<string, any> = {};
  for (const v of visits) {
    summary.totalFee += v.visitFee;
    summary.totalCommission += v.commissionAmount;
    summary.totalNet += v.netIncome;
    if (v.status === 'PENDING') summary.pendingCommission += v.commissionAmount;
    // Manual (agentId chara) visit-gulo ek 'none' group-e mishe jeto — naam/org diye alada.
    const key = v.agentId || ('manual:' + (v.agentName || '') + '|' + (v.organization || ''));
    if (!byAgent[key]) byAgent[key] = { agentId: v.agentId, name: v.agentName || 'No agent', organization: v.organization, count: 0, fee: 0, commission: 0, pending: 0, pendingIds: [] as string[] };
    const g = byAgent[key];
    g.count++; g.fee += v.visitFee; g.commission += v.commissionAmount;
    if (v.status === 'PENDING') { g.pending += v.commissionAmount; g.pendingIds.push(v.id); }
  }
  for (const k of ['totalFee', 'totalCommission', 'totalNet', 'pendingCommission'] as const) summary[k] = round2(summary[k]);
  const groups = Object.values(byAgent).map((g: any) => ({ ...g, fee: round2(g.fee), commission: round2(g.commission), pending: round2(g.pending) }));
  groups.sort((a: any, b: any) => b.pending - a.pending || b.commission - a.commission);
  return NextResponse.json({ success: true, visits, summary, byAgent: groups, truncated: rows.length >= 5000 });
}

export async function POST(req: Request) {
  const auth = await requireRole(['DOCTOR']);
  if (auth.error) return auth.error;
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);
  try {
    const data = schema.parse(await req.json());
    let agent: any = null;
    if (data.agentId) {
      agent = await prisma.doctorAgent.findUnique({ where: { id: data.agentId } });
      if (!agent || agent.doctorId !== doctor.id) return errorResponse(ErrorCodes.FORBIDDEN, 'Agent not in your list', 403);
    }
    const type = data.commissionType || agent?.commissionType || 'PERCENT';
    const rate = data.commissionRate ?? (agent ? Number(agent.commissionRate) : 0);
    if (type === 'PERCENT' && rate > 100) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Percent 100-er beshi hote pare na', 400);
    let visitDate = new Date();
    if (data.visitDate) {
      const key = data.visitDate.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || new Date(key + 'T00:00:00Z').toISOString().slice(0, 10) !== key) {
        return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Invalid visitDate', 400);
      }
      if (key > dhakaDateKey(new Date())) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Bhabishyot tarikh-e visit record hobe na', 400);
      visitDate = data.visitDate.length <= 10 ? zonedToUtc(key, '12:00') : new Date(data.visitDate);
    }
    const commission = round2(type === 'PERCENT' ? (data.visitFee * rate) / 100 : rate);
    if (commission > data.visitFee) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Commission visit fee-er cheye beshi', 400);

    const visit = await prisma.doctorVisit.create({
      data: {
        doctorId: doctor.id,
        agentId: agent?.id || null,
        visitDate,
        patientName: data.patientName?.trim() || null,
        agentName: data.agentName?.trim() || agent?.name || null,
        organization: data.organization?.trim() || agent?.organization || null,
        visitFee: data.visitFee,
        commissionType: type,
        commissionRate: rate,
        commissionAmount: commission,
        netIncome: round2(data.visitFee - commission),
        note: data.note?.trim() || null,
      },
    });
    return NextResponse.json({ success: true, visit: { ...visit, visitFee: Number(visit.visitFee), commissionAmount: Number(visit.commissionAmount), netIncome: Number(visit.netIncome) } });
  } catch (error) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed', 500);
  }
}

export async function PATCH(req: Request) {
  const auth = await requireRole(['DOCTOR']);
  if (auth.error) return auth.error;
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);
  try {
    const data = bulkSchema.parse(await req.json());
    const ids = [...new Set(data.ids)];
    // Shudhu ulto status theke bodlabe — PAID abar PAID korle paidAt bodlabe na.
    const r = await prisma.doctorVisit.updateMany({
      where: { doctorId: doctor.id, id: { in: ids }, status: data.status === 'PAID' ? 'PENDING' : 'PAID' },
      data: { status: data.status, paidAt: data.status === 'PAID' ? new Date() : null },
    });
    return NextResponse.json({ success: true, updated: r.count });
  } catch (error) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed', 500);
  }
}
