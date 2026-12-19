import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireHospitalAccess, type HospitalRole } from '@/lib/hospital-access';
import { ensureSubscription } from '@/lib/hospital-subscription';

const ROLES: HospitalRole[] = ['OWNER', 'ADMIN'];

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: ROLES });
  if (access.error) return access.error;

  const sub = await ensureSubscription(id);
  const [plans, branches, doctors, staff, invoices] = await Promise.all([
    prisma.hospitalPlan.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    prisma.hospitalBranch.count({ where: { hospitalId: id, deletedAt: null } }),
    prisma.hospitalDoctor.count({ where: { hospitalId: id, status: { in: ['ACTIVE', 'PENDING'] } } }),
    prisma.hospitalMember.count({ where: { hospitalId: id, status: 'ACTIVE' } }),
    prisma.platformInvoice.findMany({ where: { hospitalId: id }, orderBy: { seq: 'desc' }, take: 24 }),
  ]);

  const daysLeft = sub ? Math.max(0, Math.ceil((sub.currentPeriodEnd.getTime() - Date.now()) / 86400000)) : 0;

  return NextResponse.json({
    subscription: sub
      ? {
          status: sub.status,
          planName: sub.plan.name,
          planCode: sub.plan.code,
          billingCycle: sub.billingCycle,
          trialEndsAt: sub.trialEndsAt,
          currentPeriodEnd: sub.currentPeriodEnd,
          daysLeft,
          priceMonthly: Number(sub.plan.priceMonthly),
          priceYearly: Number(sub.plan.priceYearly),
        }
      : null,
    usage: sub
      ? {
          branches: { used: branches, max: sub.plan.maxBranches },
          doctors: { used: doctors, max: sub.plan.maxDoctors },
          staff: { used: staff, max: sub.plan.maxStaff },
        }
      : null,
    plans: plans.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      description: p.description,
      priceMonthly: Number(p.priceMonthly),
      priceYearly: Number(p.priceYearly),
      maxBranches: p.maxBranches,
      maxDoctors: p.maxDoctors,
      maxStaff: p.maxStaff,
    })),
    invoices: invoices.map((i) => ({
      id: i.id,
      number: i.number,
      periodStart: i.periodStart,
      periodEnd: i.periodEnd,
      amount: Number(i.amount),
      status: i.status,
      dueDate: i.dueDate,
      paidAt: i.paidAt,
    })),
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: ROLES });
  if (access.error) return access.error;
  const sub = await ensureSubscription(id);
  if (!sub) return NextResponse.json({ error: 'No subscription' }, { status: 404 });
  let b: any = {}; try { b = await req.json(); } catch {}
  if (b.action === 'cancel') {
    await prisma.hospitalSubscription.update({ where: { hospitalId: id }, data: { status: 'CANCELLED' } });
    return NextResponse.json({ success: true, status: 'CANCELLED', note: 'Cancelled. Reactivate anytime from this page.' });
  }
  if (b.action === 'reactivate') {
    const end = new Date(Date.now() + 30 * 86400000);
    await prisma.hospitalSubscription.update({ where: { hospitalId: id }, data: { status: 'TRIAL', currentPeriodStart: new Date(), currentPeriodEnd: end, trialEndsAt: end } });
    return NextResponse.json({ success: true, status: 'TRIAL' });
  }
  if (b.action === 'changePlan' && b.planId) {
    const plan = await prisma.hospitalPlan.findFirst({ where: { id: b.planId, isActive: true } });
    if (!plan) return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
    const [branches, doctors, staff] = await Promise.all([
      prisma.hospitalBranch.count({ where: { hospitalId: id, deletedAt: null } }),
      prisma.hospitalDoctor.count({ where: { hospitalId: id, status: { in: ['ACTIVE','PENDING'] } } }),
      prisma.hospitalMember.count({ where: { hospitalId: id, status: 'ACTIVE' } }),
    ]);
    if ((plan.maxBranches >= 0 && branches > plan.maxBranches) || (plan.maxDoctors >= 0 && doctors > plan.maxDoctors) || (plan.maxStaff >= 0 && staff > plan.maxStaff))
      return NextResponse.json({ error: 'Current usage is above this plan. Reduce branches/doctors/staff first.' }, { status: 409 });
    await prisma.hospitalSubscription.update({ where: { hospitalId: id }, data: { planId: plan.id, status: sub.status === 'CANCELLED' ? 'TRIAL' : sub.status } });
    return NextResponse.json({ success: true, plan: plan.name });
  }
  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
