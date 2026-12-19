import { prisma } from '@/lib/prisma';
import { DEFAULT_PLANS, isUnlimited } from '@/lib/hospital-plans';

type Db = Pick<typeof prisma, 'hospitalSubscription' | 'hospitalPlan' | 'hospitalBranch' | 'hospitalDoctor' | 'hospitalMember'>;
export const TRIAL_DAYS = 30;
export type LimitKind = 'branches' | 'doctors' | 'staff';

/** Returns the hospital's subscription, creating a 30-day trial if missing. null = no plans exist yet. */
export async function ensureSubscription(hospitalId: string, db: Db = prisma) {
  const existing = await db.hospitalSubscription.findUnique({ where: { hospitalId }, include: { plan: true } });
  if (existing) return existing;
  let plans = await db.hospitalPlan.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } });
  if (plans.length === 0) {
    for (const p of DEFAULT_PLANS) await (db.hospitalPlan as any).upsert({ where: { code: p.code }, update: {}, create: p });
    plans = await db.hospitalPlan.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } });
  }
  if (plans.length === 0) return null;
  const plan = plans.find((p) => p.code === 'GROWTH') ?? plans[0];
  const now = new Date();
  const end = new Date(now.getTime() + TRIAL_DAYS * 86400000);
  return db.hospitalSubscription.upsert({
    where: { hospitalId },
    update: {},
    create: {
      hospitalId,
      planId: plan.id,
      status: 'TRIAL',
      billingCycle: 'MONTHLY',
      trialEndsAt: end,
      currentPeriodStart: now,
      currentPeriodEnd: end,
    },
    include: { plan: true },
  });
}

/** Returns an error message if adding one more is not allowed, otherwise null. */
export async function checkPlanLimit(hospitalId: string, kind: LimitKind, db: Db = prisma): Promise<string | null> {
  const sub = await ensureSubscription(hospitalId, db);
  if (!sub) return null;
  if (sub.status === 'SUSPENDED' || sub.status === 'CANCELLED') {
    return 'This hospital subscription is not active. Please contact Tshastho support.';
  }
  const max = kind === 'branches' ? sub.plan.maxBranches : kind === 'doctors' ? sub.plan.maxDoctors : sub.plan.maxStaff;
  if (isUnlimited(max)) return null;
  let used = 0;
  if (kind === 'branches') {
    used = await db.hospitalBranch.count({ where: { hospitalId, deletedAt: null } });
  } else if (kind === 'doctors') {
    used = await db.hospitalDoctor.count({ where: { hospitalId, status: { in: ['ACTIVE', 'PENDING'] } } });
  } else {
    used = await db.hospitalMember.count({ where: { hospitalId, status: 'ACTIVE' } });
  }
  if (used >= max) {
    return `Your ${sub.plan.name} plan allows ${max} ${kind}. Please upgrade your plan to add more.`;
  }
  return null;
}
