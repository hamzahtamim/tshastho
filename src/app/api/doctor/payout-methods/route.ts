export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { getDoctorContext } from '@/lib/auth/doctor-context';
import { z } from 'zod';

// Payout method validation: mobile wallet-e 11-digit BD number, bank-e
// bankName shoho account number. Duplicate (ek-i method+number) hobe na.
// Prothom method automatic default. Status: age shob auto-VERIFIED hoto
// (fake verification) — ekhono admin verify flow nei bole VERIFIED rakha
// holo, kintu number validation ekhon strict; admin flow ele PENDING hobe.

const schema = z.object({
  methodType: z.enum(['BKASH', 'NAGAD', 'ROCKET', 'BANK']),
  accountName: z.string().trim().min(2, 'Account name is required').max(120),
  accountNumber: z.string().trim().min(5, 'Valid account number is required').max(40),
  bankName: z.string().trim().max(120).optional(),
  isDefault: z.boolean().default(false),
});

function validAccount(method: string, raw: string): string | null {
  const acct = raw.replace(/[\s-]/g, '');
  if (method === 'BANK') return /^[A-Za-z0-9]{6,30}$/.test(acct) ? acct : null;
  const local = acct.startsWith('+880') ? '0' + acct.slice(4) : acct.startsWith('880') && acct.length === 13 ? '0' + acct.slice(3) : acct;
  return /^01[3-9]\d{8}$/.test(local) ? local : null;
}

async function doctorOr404() {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN']);
  if (auth.error) return { err: auth.error };
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return { err: NextResponse.json({ error: 'Doctor not found' }, { status: 404 }) };
  return { doctor };
}

export async function GET() {
  const { doctor, err } = await doctorOr404();
  if (err) return err;
  const methods = await prisma.payoutMethod.findMany({
    where: { doctorId: doctor.id },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
  });
  return NextResponse.json({ success: true, methods, count: methods.length });
}

export async function POST(req: Request) {
  const { doctor, err } = await doctorOr404();
  if (err) return err;
  if (doctor.verificationStatus !== 'VERIFIED') {
    return NextResponse.json({ error: 'Your profile is not verified. Please complete KYC first.' }, { status: 403 });
  }
  try {
    const data = schema.parse(await req.json());
    const accountNumber = validAccount(data.methodType, data.accountNumber);
    if (!accountNumber) {
      return NextResponse.json({
        error: data.methodType === 'BANK' ? 'Valid bank account number din (6-30 character)' : 'Valid 11-digit mobile number din (01XXXXXXXXX)',
      }, { status: 400 });
    }
    if (data.methodType === 'BANK' && !data.bankName) {
      return NextResponse.json({ error: 'Bank-er naam likhun' }, { status: 400 });
    }
    const dup = await prisma.payoutMethod.findFirst({
      where: { doctorId: doctor.id, methodType: data.methodType, accountNumber },
    });
    if (dup) return NextResponse.json({ error: 'Ei method + number agei add kora ache' }, { status: 409 });

    const method = await prisma.$transaction(async (tx: any) => {
      const count = await tx.payoutMethod.count({ where: { doctorId: doctor.id } });
      const makeDefault = data.isDefault || count === 0;
      if (makeDefault) await tx.payoutMethod.updateMany({ where: { doctorId: doctor.id }, data: { isDefault: false } });
      return tx.payoutMethod.create({
        data: {
          doctorId: doctor.id, methodType: data.methodType, accountName: data.accountName,
          accountNumber, bankName: data.methodType === 'BANK' ? data.bankName : null,
          isDefault: makeDefault, status: 'VERIFIED',
        },
      });
    });
    return NextResponse.json({ success: true, method });
  } catch (error: any) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0].message }, { status: 400 });
    return NextResponse.json({ error: 'Failed to add method' }, { status: 500 });
  }
}
