import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { getDoctorContext } from '@/lib/auth/doctor-context';

// Payroll generate / approve / pay.
// POST { action:'generate', month:'YYYY-MM' }
// POST { action:'approve', id }  |  { action:'pay', id, paymentMethod }
// Hisab: earned = (basic+allowance) / masher din * payable din
// payable din = present + approved leave (attendance thakle);
// attendance na thakle full month, kintu joining mashe joining theke pro-rata.
// Advance installment + approved bonus/overtime/penalty auto jog-biyog.
// Advance recovered / adjustment APPLIED shudhu PAID holei hoy (draft-e na).

const n = (v: any) => Number(v || 0);
const round2 = (v: number) => Math.round(v * 100) / 100;

async function doctorOrError() {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN']);
  if (auth.error) return { error: auth.error, doctor: null as any };
  const doctor = await getDoctorContext(auth.user);
  if (!doctor) return { error: errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404), doctor: null as any };
  return { error: null, doctor };
}


// HR table setup na thakle (schema merge/db push hoyni) clear warning —
// generic 500 na. Prisma client-e model na thaka, P2021 (table nai),
// P2022 (column nai) — tin-tai setupRequired.
const HR_SETUP_MESSAGE =
  'HR table ekhono setup hoyni. Terminal-e chalao: node doctor-hr-fix2/merge-doctor-hr-schema.mjs && npx prisma generate && npx prisma db push (age database backup nao, data-loss warning ashle STOP).';
function isSetupError(e: any): boolean {
  const m = String(e?.message || e || '');
  return e?.code === 'P2021' || e?.code === 'P2022' ||
    /doctorHr[A-Za-z]*|does not exist|Unknown argument|Unknown field/i.test(m);
}
function setupResponse() {
  return NextResponse.json(
    { success: false, setupRequired: true, rows: [], message: HR_SETUP_MESSAGE },
    { status: 503 }
  );
}

export async function POST(req: Request) {
  const { error, doctor } = await doctorOrError();
  if (error) return error;
  const db: any = prisma as any;
  const body = await req.json().catch(() => ({}));

  if (!db.doctorHrPayroll || !db.doctorHrSalaryProfile) return setupResponse();
  try {
    if (body.action === 'generate') {
      const month = String(body.month || '');
      if (!/^\d{4}-\d{2}$/.test(month)) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'month YYYY-MM format-e dao', 400);
      const [y, m] = month.split('-').map(Number);
      const workingDays = new Date(y, m, 0).getDate();
      const from = `${month}-01`;
      const to = `${month}-${String(workingDays).padStart(2, '0')}`;

      const profiles = await db.doctorHrSalaryProfile.findMany({
        where: { doctorId: doctor.id, status: 'ACTIVE' },
      });
      if (!profiles.length) {
        return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Age Salary page-e staff-er salary set koro', 400);
      }

      const results: any[] = [];
      for (const p of profiles) {
        const existing = await db.doctorHrPayroll.findUnique({
          where: { doctorId_staffId_month: { doctorId: doctor.id, staffId: p.staffId, month } },
        });
        if (existing && existing.status !== 'DRAFT') {
          results.push({ staffId: p.staffId, skipped: existing.status });
          continue;
        }

        const [attendance, leaves, advances, adjustments, hrProfile] = await Promise.all([
          prisma.staffAttendance.findMany({
            where: { staffId: p.staffId, date: { gte: from, lte: to } },
            select: { date: true, status: true },
          }),
          db.doctorHrLeave.findMany({
            where: { doctorId: doctor.id, staffId: p.staffId, status: 'APPROVED', fromDate: { lte: to }, toDate: { gte: from } },
          }),
          db.doctorHrAdvance.findMany({
            where: { doctorId: doctor.id, staffId: p.staffId, status: 'ACTIVE' },
          }),
          db.doctorHrAdjustment.findMany({
            where: { doctorId: doctor.id, staffId: p.staffId, month, status: 'APPROVED' },
          }),
          db.doctorHrProfile.findUnique({
            where: { doctorId_staffId: { doctorId: doctor.id, staffId: p.staffId } },
            select: { joiningDate: true },
          }),
        ]);

        const presentDays = new Set(attendance.filter((a: any) => a.status !== 'ABSENT').map((a: any) => a.date)).size;
        let leaveDays = 0;
        for (const l of leaves) {
          const s = l.fromDate < from ? from : l.fromDate;
          const e = l.toDate > to ? to : l.toDate;
          leaveDays += Math.max(0, Math.round((Date.parse(e) - Date.parse(s)) / 86400000) + 1);
        }

        let payableDays: number;
        let attendanceMissing = false;
        if (attendance.length > 0) {
          payableDays = Math.min(workingDays, presentDays + leaveDays);
        } else if (hrProfile?.joiningDate && hrProfile.joiningDate.slice(0, 7) === month) {
          payableDays = workingDays - Number(hrProfile.joiningDate.slice(8, 10)) + 1;
          attendanceMissing = true;
        } else {
          payableDays = workingDays;
          attendanceMissing = true;
        }
        const absentDays = Math.max(0, workingDays - payableDays);

        const allowances = n(p.houseRent) + n(p.medical) + n(p.transport) + n(p.otherAllowance);
        const gross = n(p.basicSalary) + allowances;
        const earnedBasic = round2((gross / workingDays) * payableDays);

        let bonus = 0, overtime = 0, incentive = 0, penalty = 0;
        for (const a of adjustments) {
          if (a.type === 'BONUS') bonus += n(a.amount);
          else if (a.type === 'OVERTIME') overtime += n(a.amount);
          else if (a.type === 'INCENTIVE') incentive += n(a.amount);
          else penalty += n(a.amount); // PENALTY | DEDUCTION
        }

        let advanceDeducted = 0;
        for (const adv of advances) {
          const outstanding = n(adv.amount) - n(adv.recovered);
          if (outstanding <= 0) continue;
          const share = Math.ceil(n(adv.amount) / Math.max(1, adv.installments));
          advanceDeducted += Math.min(outstanding, share);
        }

        const deductions = round2(n(p.fixedDeduction) + penalty);
        const netPayable = Math.max(0, round2(earnedBasic + bonus + overtime + incentive - deductions - advanceDeducted));

        const data = {
          doctorId: doctor.id, staffId: p.staffId, chamberId: p.chamberId, month,
          payslipNo: existing?.payslipNo || `PAY-${month.replace('-', '')}-${p.staffId.slice(-6).toUpperCase()}`,
          basicSalary: n(p.basicSalary), allowances, workingDays,
          presentDays: attendance.length ? presentDays : payableDays,
          absentDays, leaveDays, earnedBasic, bonus, overtime, incentive,
          deductions, advanceDeducted, netPayable,
          status: 'DRAFT',
          notes: attendanceMissing ? 'Attendance data chilo na — full/pro-rata month dhora hoyeche, check kore approve koro' : null,
        };
        const row = existing
          ? await db.doctorHrPayroll.update({ where: { id: existing.id }, data })
          : await db.doctorHrPayroll.create({ data });
        results.push({ staffId: p.staffId, payrollId: row.id, netPayable, attendanceMissing });
      }
      return NextResponse.json({ success: true, month, results });
    }

    if (body.action === 'approve' || body.action === 'pay') {
      const row = await db.doctorHrPayroll.findFirst({ where: { id: body.id, doctorId: doctor.id } });
      if (!row) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Payroll not found', 404);

      if (body.action === 'approve') {
        if (row.status !== 'DRAFT') return errorResponse(ErrorCodes.VALIDATION_ERROR, `Status ${row.status} — approve hobe na`, 400);
        const updated = await db.doctorHrPayroll.update({ where: { id: row.id }, data: { status: 'APPROVED' } });
        return NextResponse.json({ success: true, row: updated });
      }

      // pay
      if (row.status === 'PAID') return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Agei paid', 400);
      if (row.status === 'CANCELLED') return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Cancelled payroll pay hobe na', 400);
      const updated = await prisma.$transaction(async (tx: any) => {
        const paid = await tx.doctorHrPayroll.update({
          where: { id: row.id },
          data: { status: 'PAID', paidAmount: n(row.netPayable), paidAt: new Date(), paymentMethod: body.paymentMethod || 'CASH' },
        });
        // advance recovery ekhon-i (paid hole)
        let remaining = n(row.advanceDeducted);
        if (remaining > 0) {
          const advances = await tx.doctorHrAdvance.findMany({
            where: { doctorId: doctor.id, staffId: row.staffId, status: 'ACTIVE' },
            orderBy: { createdAt: 'asc' },
          });
          for (const adv of advances) {
            if (remaining <= 0) break;
            const outstanding = n(adv.amount) - n(adv.recovered);
            const take = Math.min(outstanding, remaining);
            if (take <= 0) continue;
            const recovered = n(adv.recovered) + take;
            await tx.doctorHrAdvance.update({
              where: { id: adv.id },
              data: { recovered, status: recovered >= n(adv.amount) ? 'SETTLED' : 'ACTIVE' },
            });
            remaining -= take;
          }
        }
        await tx.doctorHrAdjustment.updateMany({
          where: { doctorId: doctor.id, staffId: row.staffId, month: row.month, status: 'APPROVED' },
          data: { status: 'APPLIED' },
        });
        return paid;
      });
      return NextResponse.json({ success: true, row: updated });
    }

    return errorResponse(ErrorCodes.VALIDATION_ERROR, 'action: generate | approve | pay', 400);
  } catch (e) {
    console.error('[DOCTOR_HR_PAYROLL]', e);
    if (isSetupError(e)) return setupResponse();
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Payroll kaj hoyni — abar chesta koro', 500);
  }
}
