export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { z } from 'zod';
import { getDoctorContext } from '@/lib/auth/doctor-context';

// Payout hisab earnings page-er sathe ek-i:
// available = AVAILABLE earning (cancel/no-show bad) − in-flight payout
// (REQUESTED/APPROVED/PROCESSING). Age in-flight kata hoto na, tai ek-i
// taka bar bar request kora jeto. Staff account diye payout hobe na.

const METHODS = ['BKASH', 'NAGAD', 'ROCKET', 'BANK'] as const;
const schema = z.object({
  amount: z.coerce.number().finite().min(100, 'Minimum payout is 100 BDT').max(10000000),
  payoutMethodId: z.string().min(1).optional(),
  method: z.enum(METHODS).optional(),
  accountNumber: z.string().trim().min(1).optional(),
  accountName: z.string().trim().max(120).optional(),
});

function validAccount(method: string, raw: string): string | null {
  const acct = raw.replace(/[\s-]/g, '');
  if (method === 'BANK') return /^[A-Za-z0-9]{6,30}$/.test(acct) ? acct : null;
  // bKash/Nagad/Rocket: 11-digit BD mobile 01XXXXXXXXX (+880 prefix cholbe)
  const local = acct.startsWith('+880') ? '0' + acct.slice(4) : acct.startsWith('880') && acct.length === 13 ? '0' + acct.slice(3) : acct;
  return /^01[3-9]\d{8}$/.test(local) ? local : null;
}

const mask = (s?: string | null) => (s ? '••' + String(s).slice(-4) : null);
const r2 = (n: number) => Math.round(n * 100) / 100;

async function balances(tx: any, doctorId: string) {
  const [avail, inFlight, paidOut] = await Promise.all([
    tx.doctorEarning.findMany({
      where: { doctorId, status: 'AVAILABLE' },
      select: { netAmount: true, appointmentId: true, appointment: { select: { status: true } } },
    }),
    tx.doctorPayout.aggregate({
      where: { doctorId, status: { in: ['REQUESTED', 'APPROVED', 'PROCESSING'] } },
      _sum: { amount: true },
    }),
    tx.doctorPayout.aggregate({ where: { doctorId, status: 'COMPLETED' }, _sum: { amount: true } }),
  ]);
  // Ek appointment ekbar-i: duplicate legacy earning row thakle
  // available double dekhaito, tai appointmentId diye dedupe.
  const seenAppt = new Set<string>();
  const availableGross = avail
    .filter((e: any) => !['CANCELLED', 'NO_SHOW'].includes(e.appointment?.status))
    .filter((e: any) => {
      if (!e.appointmentId) return true;
      if (seenAppt.has(e.appointmentId)) return false;
      seenAppt.add(e.appointmentId); return true;
    })
    .reduce((a: number, e: any) => a + Number(e.netAmount || 0), 0);
  const inFlightAmt = Number(inFlight._sum.amount || 0);
  return {
    availableGross: r2(availableGross),
    payoutInFlight: r2(inFlightAmt),
    paidOut: r2(Number(paidOut._sum.amount || 0)),
    availableForPayout: r2(Math.max(0, availableGross - inFlightAmt)),
    overRequested: r2(Math.max(0, inFlightAmt - availableGross)),
  };
}

export async function GET() {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return NextResponse.json({ error: 'Doctor not found' }, { status: 404 });

  const [payouts, bal] = await Promise.all([
    prisma.doctorPayout.findMany({
      where: { doctorId: doctor.id },
      orderBy: { requestedAt: 'desc' },
      take: 200,
      include: { payoutMethod: { select: { methodType: true, accountNumber: true, accountName: true } } },
    }),
    balances(prisma, doctor.id),
  ]);

  return NextResponse.json({
    success: true,
    balances: bal,
    payouts: payouts.map((p: any) => ({
      id: p.id,
      payoutNumber: p.payoutNumber,
      amount: Number(p.amount),
      status: p.status,
      method: p.method || p.payoutMethod?.methodType || null,
      // Page age payout.accountNumber portho — field chhilo na, undefined dekhato.
      accountNumber: mask(p.payoutMethod?.accountNumber || p.accountInfo?.accountNumber),
      accountName: p.payoutMethod?.accountName || p.accountInfo?.accountName || null,
      requestedAt: p.requestedAt,
      completedAt: p.completedAt,
      rejectionReason: p.rejectionReason,
      createdAt: p.createdAt,
    })),
  });
}

export async function POST(req: Request) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const doctor = await getDoctorContext(auth.user!);
  if (!doctor) return NextResponse.json({ error: 'Doctor not found' }, { status: 404 });

  try {
    const data = schema.parse(await req.json());
    const amount = r2(data.amount);
    if (amount !== data.amount) {
      return NextResponse.json({ error: 'Amount-e 2 decimal-er beshi hobe na' }, { status: 400 });
    }

    // Method: saved payout method (nijer + VERIFIED) othoba manual method+number.
    let method: string, accountNumber: string, accountName: string | null = data.accountName || null;
    let payoutMethodId: string | null = null;
    if (data.payoutMethodId) {
      const m = await prisma.payoutMethod.findUnique({ where: { id: data.payoutMethodId } });
      if (!m || m.doctorId !== doctor.id) return NextResponse.json({ error: 'Payout method not found' }, { status: 404 });
      if (m.status !== 'VERIFIED') return NextResponse.json({ error: 'Ei payout method ekhono verified na' }, { status: 400 });
      method = m.methodType; accountNumber = m.accountNumber; accountName = m.accountName; payoutMethodId = m.id;
    } else {
      if (!data.method || !data.accountNumber) {
        return NextResponse.json({ error: 'Payout method select korun othoba method + account number din' }, { status: 400 });
      }
      const valid = validAccount(data.method, data.accountNumber);
      if (!valid) {
        return NextResponse.json({
          error: data.method === 'BANK' ? 'Valid bank account number din (6-30 character)' : 'Valid 11-digit mobile number din (01XXXXXXXXX)',
        }, { status: 400 });
      }
      method = data.method; accountNumber = valid;
    }

    // Serializable transaction: ek sathe duto request eleo double-withdraw hobe na.
    const payout = await prisma.$transaction(async (tx: any) => {
      const bal = await balances(tx, doctor.id);
      if (amount > bal.availableForPayout) {
        throw Object.assign(new Error(`Insufficient available balance (available ৳${bal.availableForPayout})`), { status: 400 });
      }
      const payoutNumber = 'PAY-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 8).toUpperCase();
      return tx.doctorPayout.create({
        data: {
          doctorId: doctor.id, payoutNumber, amount, method, payoutMethodId,
          accountInfo: { accountNumber, accountName },
        },
      });
    }, { isolationLevel: 'Serializable' });

    return NextResponse.json({ success: true, payout: { ...payout, amount: Number(payout.amount) } });
  } catch (error: any) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0].message }, { status: 400 });
    if (error?.status === 400) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error('[PAYOUT_REQUEST_ERROR]', error);
    return NextResponse.json({ error: 'Failed to request payout' }, { status: 500 });
  }
}
