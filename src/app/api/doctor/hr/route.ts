import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { getDoctorContext } from '@/lib/auth/doctor-context';

// Doctor HR Premium — generic module endpoint (pharmacy/diagnostic HR pattern,
// kintu proper auth + ownership shoho).
// GET    /api/doctor/hr?module=leave&staffId=&chamberId=&month=&status=
// GET    /api/doctor/hr?module=summary          -> hub-er hisab
// POST   /api/doctor/hr  { module, ...fields }
// PATCH  /api/doctor/hr  { module, id, ...fields }
// DELETE /api/doctor/hr?module=leave&id=...
// Shudhu DOCTOR (nijer staff) — staff nijer salary/payroll dekhte parbe na.

const MODULES: Record<string, { model: string; fields: string[]; staff?: boolean; chamber?: boolean }> = {
  profile:    { model: 'doctorHrProfile',       staff: true, chamber: true,  fields: ['staffId','chamberId','designation','department','nidNumber','dateOfBirth','bloodGroup','presentAddress','permanentAddress','emergencyName','emergencyPhone','joiningDate','employmentType','bankName','bankAccount','bkashNumber','nagadNumber','notes'] },
  documents:  { model: 'doctorHrDocument',      staff: true,                 fields: ['staffId','type','title','url','isVerified','expiryDate','notes'] },
  salary:     { model: 'doctorHrSalaryProfile', staff: true, chamber: true,  fields: ['staffId','chamberId','basicSalary','houseRent','medical','transport','otherAllowance','fixedDeduction','paymentMethod','effectiveFrom','status','notes'] },
  payroll:    { model: 'doctorHrPayroll',       staff: true, chamber: true,  fields: ['staffId','chamberId','month','status','paidAmount','paymentMethod','notes'] },
  leave:      { model: 'doctorHrLeave',         staff: true, chamber: true,  fields: ['staffId','chamberId','type','fromDate','toDate','days','reason','status','notes'] },
  advance:    { model: 'doctorHrAdvance',       staff: true, chamber: true,  fields: ['staffId','chamberId','amount','recovered','month','installments','reason','status'] },
  bonus:      { model: 'doctorHrAdjustment',    staff: true, chamber: true,  fields: ['staffId','chamberId','type','amount','month','title','status','notes'] },
  appraisal:  { model: 'doctorHrAppraisal',     staff: true, chamber: true,  fields: ['staffId','chamberId','cycle','score','criteria','strengths','improve','comment','status'] },
  roster:     { model: 'doctorHrRoster',        staff: true, chamber: true,  fields: ['staffId','chamberId','date','shift','startTime','endTime','note'] },
  recruitment:{ model: 'doctorHrJobOpening',                 chamber: true,  fields: ['chamberId','title','department','openings','salaryRange','description','deadline','status'] },
  candidates: { model: 'doctorHrCandidate',                                  fields: ['openingId','name','phone','email','stage','interviewAt','expectedSalary','notes'] },
  onboarding: { model: 'doctorHrOnboardingItem',staff: true, chamber: true,  fields: ['staffId','chamberId','title','done','dueDate','notes'] },
  training:   { model: 'doctorHrTraining',      staff: true, chamber: true,  fields: ['staffId','chamberId','title','trainer','date','status','score','notes'] },
  letters:    { model: 'doctorHrLetter',        staff: true,                 fields: ['staffId','type','title','body','issuedAt','status'] },
  assets:     { model: 'doctorHrAsset',                      chamber: true,  fields: ['chamberId','name','category','serialNo','assignedTo','assignedAt','status','value','notes'] },
  clearance:  { model: 'doctorHrClearance',     staff: true, chamber: true,  fields: ['staffId','chamberId','lastWorkingDay','reason','checklist','pendingSalary','advanceBalance','gratuity','finalSettlement','status','notes'] },
  notices:    { model: 'doctorHrNotice',                     chamber: true,  fields: ['chamberId','title','body'] },
  policy:     { model: 'doctorHrPolicy',                                     fields: ['title','body'] },
  holidays:   { model: 'doctorHrHoliday',                    chamber: true,  fields: ['chamberId','date','title'] },
};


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

const NUMERIC = new Set(['basicSalary','houseRent','medical','transport','otherAllowance','fixedDeduction','amount','recovered','score','openings','installments','days','value','expectedSalary','pendingSalary','advanceBalance','gratuity','finalSettlement','paidAmount']);
const BOOLEAN = new Set(['isVerified', 'done']);

async function doctorOrError() {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN']);
  if (auth.error) return { error: auth.error, doctor: null as any };
  const doctor = await getDoctorContext(auth.user);
  if (!doctor) return { error: errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404), doctor: null as any };
  return { error: null, doctor };
}

function pick(mod: (typeof MODULES)[string], body: any) {
  const data: any = {};
  for (const f of mod.fields) {
    if (body[f] === undefined || body[f] === '') continue;
    if (NUMERIC.has(f)) data[f] = Number(body[f]) || 0;
    else if (BOOLEAN.has(f)) data[f] = body[f] === true || body[f] === 'true';
    else data[f] = body[f];
  }
  return data;
}

/** staffId/chamberId/assignedTo/openingId obosshoi ei doctor-er hote hobe. */
async function ownershipOk(doctorId: string, data: any): Promise<string | null> {
  const staffIds = [data.staffId, data.assignedTo].filter(Boolean);
  for (const sid of staffIds) {
    const s = await prisma.doctorStaff.findFirst({ where: { id: sid, doctorId }, select: { id: true } });
    if (!s) return 'Staff not found for this doctor';
  }
  if (data.chamberId) {
    const c = await prisma.doctorChamber.findFirst({ where: { id: data.chamberId, doctorId }, select: { id: true } });
    if (!c) return 'Chamber not found for this doctor';
  }
  if (data.openingId) {
    const o = await (prisma as any).doctorHrJobOpening.findFirst({ where: { id: data.openingId, doctorId }, select: { id: true } });
    if (!o) return 'Job opening not found for this doctor';
  }
  return null;
}

export async function GET(req: Request) {
  const { error, doctor } = await doctorOrError();
  if (error) return error;
  const sp = new URL(req.url).searchParams;
  const moduleName = sp.get('module') || 'summary';
  const db: any = prisma as any;

  if (!db.doctorHrSalaryProfile || !db.doctorHrPayroll) return setupResponse();
  try {
    if (moduleName === 'summary') {
      const month = sp.get('month') || new Date().toISOString().slice(0, 7);
      const [staff, chambers, salaryProfiles, payroll, pendingLeave, advances, openings, assetsAssigned, clearancePending] =
        await Promise.all([
          prisma.doctorStaff.count({ where: { doctorId: doctor.id, status: 'ACTIVE' } }),
          prisma.doctorChamber.count({ where: { doctorId: doctor.id, isActive: true } }),
          db.doctorHrSalaryProfile.count({ where: { doctorId: doctor.id, status: 'ACTIVE' } }),
          db.doctorHrPayroll.aggregate({ where: { doctorId: doctor.id, month, status: { not: 'CANCELLED' } }, _sum: { netPayable: true, paidAmount: true }, _count: { _all: true } }),
          db.doctorHrLeave.count({ where: { doctorId: doctor.id, status: 'PENDING' } }),
          db.doctorHrAdvance.aggregate({ where: { doctorId: doctor.id, status: 'ACTIVE' }, _sum: { amount: true, recovered: true } }),
          db.doctorHrJobOpening.count({ where: { doctorId: doctor.id, status: 'OPEN' } }),
          db.doctorHrAsset.count({ where: { doctorId: doctor.id, status: 'ASSIGNED' } }),
          db.doctorHrClearance.count({ where: { doctorId: doctor.id, status: 'PENDING' } }),
        ]);
      const monthlySalaryCost = await db.doctorHrSalaryProfile.findMany({
        where: { doctorId: doctor.id, status: 'ACTIVE' },
        select: { basicSalary: true, houseRent: true, medical: true, transport: true, otherAllowance: true, fixedDeduction: true },
      });
      const salaryCost = monthlySalaryCost.reduce((s: number, r: any) =>
        s + Number(r.basicSalary) + Number(r.houseRent) + Number(r.medical) + Number(r.transport) + Number(r.otherAllowance) - Number(r.fixedDeduction), 0);
      return NextResponse.json({
        success: true, month,
        summary: {
          activeStaff: staff, chambers, salaryProfiles, monthlySalaryCost: salaryCost,
          payrollCount: payroll._count._all,
          payrollNet: Number(payroll._sum.netPayable || 0),
          payrollPaid: Number(payroll._sum.paidAmount || 0),
          payrollDue: Number(payroll._sum.netPayable || 0) - Number(payroll._sum.paidAmount || 0),
          pendingLeave,
          advanceOutstanding: Number(advances._sum.amount || 0) - Number(advances._sum.recovered || 0),
          openJobs: openings, assetsAssigned, clearancePending,
        },
      });
    }

    const mod = MODULES[moduleName];
    if (!mod) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Unknown HR module', 400);
    const where: any = { doctorId: doctor.id };
    for (const k of ['staffId', 'chamberId', 'month', 'status', 'type', 'stage', 'cycle', 'date', 'openingId']) {
      const v = sp.get(k);
      if (v && mod.fields.includes(k)) where[k] = v;
    }
    const rows = await db[mod.model].findMany({ where, orderBy: { createdAt: 'desc' }, take: 500 });
    return NextResponse.json({ success: true, rows });
  } catch (e: any) {
    console.error('[DOCTOR_HR_GET]', e);
    if (isSetupError(e)) return setupResponse();
    return NextResponse.json({ success: false, rows: [], message: 'HR data load hoyni — abar chesta koro.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const { error, doctor } = await doctorOrError();
  if (error) return error;
  const body = await req.json().catch(() => ({}));
  const mod = MODULES[body.module || ''];
  if (!mod) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Unknown HR module', 400);
  const data = pick(mod, body);
  if (mod.staff && !data.staffId && body.module !== 'training') {
    return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Staff select koro', 400);
  }
  if (!(prisma as any)[mod.model]) return setupResponse();
  const bad = await ownershipOk(doctor.id, data);
  if (bad) return errorResponse(ErrorCodes.VALIDATION_ERROR, bad, 400);
  try {
    const row = await (prisma as any)[mod.model].create({ data: { ...data, doctorId: doctor.id } });
    return NextResponse.json({ success: true, row }, { status: 201 });
  } catch (e: any) {
    if (e?.code === 'P2002') return errorResponse(ErrorCodes.CONFLICT, 'Ei record age thekei ache (duplicate)', 409);
    if (isSetupError(e)) return setupResponse();
    console.error('[DOCTOR_HR_POST]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Save hoyni', 500);
  }
}

export async function PATCH(req: Request) {
  const { error, doctor } = await doctorOrError();
  if (error) return error;
  const body = await req.json().catch(() => ({}));
  const mod = MODULES[body.module || ''];
  if (!mod || !body.id) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'module + id lagbe', 400);
  const data = pick(mod, body);
  if (!(prisma as any)[mod.model]) return setupResponse();
  delete data.staffId; // staff bodlano jabe na — notun record banao
  const bad = await ownershipOk(doctor.id, data);
  if (bad) return errorResponse(ErrorCodes.VALIDATION_ERROR, bad, 400);
  if (body.module === 'leave' && data.status && data.status !== 'PENDING') data.decidedAt = new Date();
  try {
    const res = await (prisma as any)[mod.model].updateMany({
      where: { id: body.id, doctorId: doctor.id }, data,
    });
    if (res.count === 0) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Record not found', 404);
    const row = await (prisma as any)[mod.model].findUnique({ where: { id: body.id } });
    return NextResponse.json({ success: true, row });
  } catch (e) {
    if (isSetupError(e)) return setupResponse();
    console.error('[DOCTOR_HR_PATCH]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Update hoyni', 500);
  }
}

export async function DELETE(req: Request) {
  const { error, doctor } = await doctorOrError();
  if (error) return error;
  const sp = new URL(req.url).searchParams;
  const mod = MODULES[sp.get('module') || ''];
  const id = sp.get('id');
  if (!mod || !id) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'module + id lagbe', 400);
  if (sp.get('module') === 'payroll') {
    return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Payroll delete hobe na — status CANCELLED koro', 400);
  }
  if (!(prisma as any)[mod.model]) return setupResponse();
  let res: any;
  try {
    res = await (prisma as any)[mod.model].deleteMany({ where: { id, doctorId: doctor.id } });
  } catch (e) {
    if (isSetupError(e)) return setupResponse();
    throw e;
  }
  if (res.count === 0) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Record not found', 404);
  return NextResponse.json({ success: true });
}
