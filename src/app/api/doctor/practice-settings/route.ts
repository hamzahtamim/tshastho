import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { getDoctorContext } from '@/lib/auth/doctor-context';

// Region presets ekhanei (age '@/lib/region/presets' import chhilo, kintu oi
// file repo-te chhilo na bole page/API load-i hoto na). BD default schema-r
// default-er shathe miliye.
const REGIONS = [
  { code: 'BD', name: 'Bangladesh', currency: 'BDT', timezone: 'Asia/Dhaka', dateFormat: 'DD/MM/YYYY', language: 'bn', bookingMode: 'SERIAL', feeCollector: 'RECEPTION', reportVisitFreeDays: 7, privacyLabel: 'Bangladesh PDPA / DGHS', licenseLabel: 'BMDC Registration No.' },
  { code: 'IN', name: 'India', currency: 'INR', timezone: 'Asia/Kolkata', dateFormat: 'DD/MM/YYYY', language: 'hi', bookingMode: 'SLOT', feeCollector: 'RECEPTION', reportVisitFreeDays: 7, privacyLabel: 'DPDP Act 2023', licenseLabel: 'NMC Registration No.' },
  { code: 'PK', name: 'Pakistan', currency: 'PKR', timezone: 'Asia/Karachi', dateFormat: 'DD/MM/YYYY', language: 'ur', bookingMode: 'SERIAL', feeCollector: 'RECEPTION', reportVisitFreeDays: 7, privacyLabel: 'PECA / PDPB', licenseLabel: 'PMC Registration No.' },
  { code: 'MY', name: 'Malaysia', currency: 'MYR', timezone: 'Asia/Kuala_Lumpur', dateFormat: 'DD/MM/YYYY', language: 'ms', bookingMode: 'SLOT', feeCollector: 'DOCTOR', reportVisitFreeDays: 14, privacyLabel: 'PDPA 2010', licenseLabel: 'MMC Registration No.' },
  { code: 'SA', name: 'Saudi Arabia', currency: 'SAR', timezone: 'Asia/Riyadh', dateFormat: 'DD/MM/YYYY', language: 'ar', bookingMode: 'SLOT', feeCollector: 'RECEPTION', reportVisitFreeDays: 14, privacyLabel: 'PDPL', licenseLabel: 'SCFHS License No.' },
  { code: 'AE', name: 'UAE', currency: 'AED', timezone: 'Asia/Dubai', dateFormat: 'DD/MM/YYYY', language: 'ar', bookingMode: 'SLOT', feeCollector: 'RECEPTION', reportVisitFreeDays: 14, privacyLabel: 'UAE PDPL', licenseLabel: 'DHA/DOH License No.' },
  { code: 'GB', name: 'United Kingdom', currency: 'GBP', timezone: 'Europe/London', dateFormat: 'DD/MM/YYYY', language: 'en', bookingMode: 'SLOT', feeCollector: 'DOCTOR', reportVisitFreeDays: 14, privacyLabel: 'UK GDPR', licenseLabel: 'GMC Registration No.' },
  { code: 'US', name: 'United States', currency: 'USD', timezone: 'America/New_York', dateFormat: 'MM/DD/YYYY', language: 'en', bookingMode: 'SLOT', feeCollector: 'DOCTOR', reportVisitFreeDays: 14, privacyLabel: 'HIPAA', licenseLabel: 'State License No.' },
];
const getRegion = (code?: string | null) => REGIONS.find((r) => r.code === code) || REGIONS[0];
const AGENT_COMMISSION_NOTE = 'Agent commission dile rogi-r fee theke agent-ke ongsho jabe. Nijer desher niyom (BMDC code of conduct) mene chalu korun — referral-er binimoye commission onek jaygay nishiddho.';

import { z } from 'zod';

const codes = REGIONS.map((r) => r.code) as [string, ...string[]];

const validTz = (tz: string) => {
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; }
};

const schema = z.object({
  regionCode: z.enum(codes),
  currency: z.string().length(3),
  timezone: z.string().refine(validTz, 'Invalid timezone'),
  dateFormat: z.enum(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']),
  language: z.string().min(2).max(5),
  defaultBookingMode: z.enum(['SERIAL', 'SLOT']),
  feeCollector: z.enum(['RECEPTION', 'DOCTOR']),
  reportVisitFreeDays: z.coerce.number().int().min(0).max(90),
  agentCommissionEnabled: z.boolean(),
  licenseNumber: z.string().max(60).optional().nullable(),
});

const fromPreset = (code?: string | null) => {
  const r = getRegion(code);
  return {
    regionCode: r.code, currency: r.currency, timezone: r.timezone, dateFormat: r.dateFormat,
    language: r.language, defaultBookingMode: r.bookingMode, feeCollector: r.feeCollector,
    reportVisitFreeDays: r.reportVisitFreeDays, agentCommissionEnabled: false, licenseNumber: null as string | null,
  };
};

export async function GET() {
  const auth = await requireRole(['DOCTOR', 'DOCTOR_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);
  const row = await prisma.doctorPracticeSettings.findUnique({ where: { doctorId: doctor.id } });
  if (!row) return NextResponse.json({ success: true, saved: false, settings: fromPreset('BD') });
  const { id, doctorId, createdAt, updatedAt, ...rest } = row as any;
  const settings = { ...fromPreset(rest.regionCode), ...Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== null && v !== undefined && v !== '')) };
  return NextResponse.json({ success: true, saved: true, settings });
}

export async function PUT(req: Request) {
  const auth = await requireRole(['DOCTOR']);
  if (auth.error) return auth.error;
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);
  try {
    const d = schema.parse(await req.json());
    const data = { ...d, currency: d.currency.toUpperCase(), licenseNumber: d.licenseNumber?.trim() || null };
    await prisma.doctorPracticeSettings.upsert({
      where: { doctorId: doctor.id },
      create: { doctorId: doctor.id, ...data },
      update: data,
    });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    console.error('[PRACTICE_SETTINGS]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed', 500);
  }
}
