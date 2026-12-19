import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { HttpError, ROLE_VALUES, assignableRoles, canManageTarget, needsBranches } from '@/lib/hospital-team';
import { verifyActionOtp } from '@/lib/hospital-otp';

const bodySchema = z.strictObject({
  role: z.enum(ROLE_VALUES).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
  branchIds: z.array(z.string().trim().min(1)).max(100).optional(),
  otp: z.string().trim().regex(/^\d{6}$/).optional(),
});

function fail(e: unknown) {
  if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
  if ((e as { code?: string } | null)?.code === 'P2034') {
    return NextResponse.json({ error: 'Another change was in progress. Please try again.' }, { status: 409 });
  }
  console.error('[HOSPITAL_MEMBER]', e instanceof Error ? e.message : e);
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}

const LAST_OWNER = 'A hospital must always have at least one active owner';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; memberId: string }> }
) {
  const { id, memberId } = await params;
  const access = await requireHospitalAccess(id, { roles: ['OWNER', 'ADMIN'] });
  if (access.error) return access.error;
  const { user, member } = access;

  let b: z.infer<typeof bodySchema>;
  try {
    b = bodySchema.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : 'Invalid JSON';
    return NextResponse.json({ error: `Invalid request: ${msg}` }, { status: 400 });
  }
  if (b.role === undefined && b.status === undefined && b.branchIds === undefined) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  }

  const pre = await prisma.hospitalMember.findFirst({
    where: { id: memberId, hospitalId: id, status: { not: 'REMOVED' } },
    select: { role: true },
  });
  const otpNeeded = !!pre && (pre.role === 'OWNER' || b.role === 'OWNER');
  if (otpNeeded) {
    if (!b.otp) {
      return NextResponse.json(
        { error: 'Confirmation code required', otpRequired: true, action: 'MEMBER_CHANGE' },
        { status: 428 }
      );
    }
    try {
      await verifyActionOtp(
        { userId: user.id, hospitalId: id, action: 'MEMBER_CHANGE', targetId: memberId },
        b.otp
      );
    } catch (e) {
      return fail(e);
    }
  }

  try {
    const result = await prisma.$transaction(
      async (tx) => {
        const target = await tx.hospitalMember.findFirst({
          where: { id: memberId, hospitalId: id, status: { not: 'REMOVED' } },
          select: { id: true, userId: true, role: true, status: true, branchIds: true },
        });
        if (!target) throw new HttpError(404, 'Member not found');
        if ((target.role === 'OWNER' || b.role === 'OWNER') && !otpNeeded) {
          throw new HttpError(409, 'Something changed. Please try again.');
        }
        if (target.userId === user.id) throw new HttpError(409, 'You cannot suspend, remove or demote yourself. Another owner must do it.');
        if (!canManageTarget(member.role, target.role)) {
          throw new HttpError(403, 'You cannot change this member');
        }
        if (b.role !== undefined && !assignableRoles(member.role).includes(b.role)) {
          throw new HttpError(403, 'You cannot assign this role');
        }

        const nextRole = b.role ?? target.role;
        const nextStatus = b.status ?? target.status;
        let nextBranches: string[] = b.branchIds ? Array.from(new Set(b.branchIds)) : target.branchIds;

        if (needsBranches(nextRole)) {
          if (nextBranches.length === 0) throw new HttpError(400, 'Pick at least one branch');
          const found = await tx.hospitalBranch.count({
            where: { id: { in: nextBranches }, hospitalId: id, deletedAt: null },
          });
          if (found !== nextBranches.length) throw new HttpError(400, 'Invalid branch selected');
        } else {
          nextBranches = [];
        }

        const losesOwner =
          target.role === 'OWNER' &&
          target.status === 'ACTIVE' &&
          (nextRole !== 'OWNER' || nextStatus !== 'ACTIVE');
        if (losesOwner) {
          const owners = await tx.hospitalMember.count({
            where: { hospitalId: id, role: 'OWNER', status: 'ACTIVE' },
          });
          if (owners <= 1) throw new HttpError(409, LAST_OWNER);
        }

        await tx.hospitalMember.update({
          where: { id: target.id },
          data: { role: nextRole, status: nextStatus, branchIds: nextBranches },
        });
        return { target, nextRole, nextStatus };
      },
      { isolationLevel: 'Serializable' }
    );

    await logHospitalAudit({
      hospitalId: id,
      userId: user.id,
      action: 'HOSPITAL_MEMBER_UPDATED',
      resource: 'HospitalMember',
      resourceId: memberId,
      ipAddress: getClientIp(req),
      details: {
        memberUserId: result.target.userId,
        from: { role: result.target.role, status: result.target.status },
        to: { role: result.nextRole, status: result.nextStatus },
      },
    });

    return NextResponse.json({ success: true });
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; memberId: string }> }
) {
  const { id, memberId } = await params;
  const access = await requireHospitalAccess(id, { roles: ['OWNER', 'ADMIN'] });
  if (access.error) return access.error;
  const { user, member } = access;

  let otp: string | undefined;
  try {
    const raw = await req.json();
    const parsed = z.object({ otp: z.string().trim().regex(/^\d{6}$/).optional() }).safeParse(raw);
    otp = parsed.success ? parsed.data.otp : undefined;
  } catch {
    otp = undefined;
  }

  const pre = await prisma.hospitalMember.findFirst({
    where: { id: memberId, hospitalId: id, status: { not: 'REMOVED' } },
    select: { role: true },
  });
  const otpNeeded = !!pre && pre.role === 'OWNER';
  if (otpNeeded) {
    if (!otp) {
      return NextResponse.json(
        { error: 'Confirmation code required', otpRequired: true, action: 'MEMBER_REMOVE' },
        { status: 428 }
      );
    }
    try {
      await verifyActionOtp(
        { userId: user.id, hospitalId: id, action: 'MEMBER_REMOVE', targetId: memberId },
        otp
      );
    } catch (e) {
      return fail(e);
    }
  }

  try {
    const target = await prisma.$transaction(
      async (tx) => {
        const t = await tx.hospitalMember.findFirst({
          where: { id: memberId, hospitalId: id, status: { not: 'REMOVED' } },
          select: { id: true, userId: true, role: true, status: true },
        });
        if (!t) throw new HttpError(404, 'Member not found');
        if (t.role === 'OWNER' && !otpNeeded) {
          throw new HttpError(409, 'Something changed. Please try again.');
        }
        if (t.userId === user.id) throw new HttpError(409, 'You cannot remove yourself. Another owner must do it.');
        if (!canManageTarget(member.role, t.role)) {
          throw new HttpError(403, 'You cannot remove this member');
        }
        if (t.role === 'OWNER' && t.status === 'ACTIVE') {
          const owners = await tx.hospitalMember.count({
            where: { hospitalId: id, role: 'OWNER', status: 'ACTIVE' },
          });
          if (owners <= 1) throw new HttpError(409, LAST_OWNER);
        }
        await tx.hospitalMember.update({ where: { id: t.id }, data: { status: 'REMOVED' } });
        return t;
      },
      { isolationLevel: 'Serializable' }
    );

    await logHospitalAudit({
      hospitalId: id,
      userId: user.id,
      action: 'HOSPITAL_MEMBER_REMOVED',
      resource: 'HospitalMember',
      resourceId: memberId,
      ipAddress: getClientIp(req),
      details: { memberUserId: target.userId, role: target.role },
    });

    return NextResponse.json({ success: true });
  } catch (e) {
    return fail(e);
  }
}
