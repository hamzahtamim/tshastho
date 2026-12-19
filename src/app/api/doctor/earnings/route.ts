export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { getDoctorContext } from '@/lib/auth/doctor-context';
import { dhakaDateKey } from '@/lib/doctor/tz';

// Doctor earnings A-to-Z — ek jaygay shob source, double-count chara:
//  1) DoctorEarning (online booking-e toiri): slotType ONLINE = video,
//     IN_PERSON = chamber appointment. Fee=gross, commission=platformFee,
//     net=netAmount. Cancel/no-show appointment-er earning hisab theke bad
//     (age cancel holeo PENDING theke jeto — ekhane excluded hishebe alada
//     dekhano hoy, total-e dhora hoy na).
//  2) WalkInEarning RECORDED: reception serial / local Rx / manual cash —
//     taka hate paoya, tai "received". (Serial appointment-e DoctorEarning
//     toiri hoy na, tai 1-er sathe double hoy na.)
//  3) DoctorVisit: visitFee - agent commission = netIncome. Commission
//     PENDING mane agent-ke dewa baki (commissionDue) — net theke kata-i ache.
//  4) ReferralUsage: DoctorReferral.doctorId holo User.id (Doctor.id na!).
//     Income = commissionAmount; order amount sub-label-e.
//  5) DoctorPayout: REQUESTED/APPROVED/PROCESSING = in-flight,
//     COMPLETED = paid out. Available-for-payout = AVAILABLE earning
//     - in-flight payout (payouts page-er summary.available ek-i hisab).
// Diagnostic commission ekhane nei: DiagnosticReferrer-er sathe doctor
// account-er kono link schema-te nei, naam/phone miliye hisab dhora
// bhul hoto. Link ele ekhane source jog hobe.
// Period (Asia/Dhaka): today / week (Shonibar theke) / month / all.
// Prottek row-r dateKey (YYYY-MM-DD) diye filter — appointment-er khetre
// appointment date, bakider khetre tader nijer date (Dhaka).
// Reconciliation: net = pending + available + received (prottek period-e).

const r2 = (n: number) => Math.round(n * 100) / 100;
const num = (v: any) => Number(v || 0);

type Source = 'VIDEO' | 'IN_PERSON' | 'WALKIN' | 'VISIT' | 'REFERRAL';
type Row = {
  id: string; dateKey: string; source: Source; label: string; sub: string;
  fee: number; commission: number; net: number; status: string;
  bucket: 'pending' | 'available' | 'received'; commissionDue: number;
  note?: string;
};

const addDays = (key: string, d: number) => {
  const [y, m, dd] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, dd + d)).toISOString().slice(0, 10);
};

function ranges(today: string) {
  const dow = new Date(today + 'T00:00:00Z').getUTCDay(); // 0=Sun..6=Sat
  const weekFrom = addDays(today, -((dow + 1) % 7)); // Shonibar shuru
  return {
    today: { from: today, to: today },
    week: { from: weekFrom, to: today },
    month: { from: today.slice(0, 8) + '01', to: today },
    all: { from: null as string | null, to: '9999-12-31' }, // future booking-er pending-o shoho
  };
}

function summarize(rows: Row[]) {
  const bySource: Record<string, any> = {};
  const s: any = {
    fee: 0, commission: 0, net: 0, count: 0,
    pending: 0, available: 0, received: 0, commissionDue: 0, bySource,
  };
  for (const row of rows) {
    s.fee += row.fee; s.commission += row.commission; s.net += row.net; s.count++;
    s[row.bucket] += row.net; s.commissionDue += row.commissionDue;
    const b = (bySource[row.source] ||= { fee: 0, commission: 0, net: 0, count: 0, pending: 0, available: 0, received: 0, commissionDue: 0 });
    b.fee += row.fee; b.commission += row.commission; b.net += row.net; b.count++;
    b[row.bucket] += row.net; b.commissionDue += row.commissionDue;
  }
  for (const k of ['fee', 'commission', 'net', 'pending', 'available', 'received', 'commissionDue']) s[k] = r2(s[k]);
  for (const b of Object.values(bySource)) for (const k of Object.keys(b)) if (k !== 'count') b[k] = r2(b[k]);
  return s;
}

export async function GET(req: Request) {
  // Earnings doctor-er nijer hisab — staff account diye khulbe na.
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const doctor: any = await getDoctorContext(user);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);

  const url = new URL(req.url);
  const limitRaw = Number(url.searchParams.get('limit') || 50);
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.trunc(limitRaw), 1), 200) : 50;
  const today = dhakaDateKey(new Date());
  const R = ranges(today);

  const [earningsAll, walkIns, visits, referral, payouts] = await Promise.all([
    prisma.doctorEarning.findMany({
      where: { doctorId: doctor.id },
      orderBy: { createdAt: 'desc' },
      take: 5000,
      include: {
        patient: { select: { id: true, name: true, email: true, phone: true } },
        appointment: { select: { id: true, date: true, time: true, slotType: true, status: true, paymentStatus: true } },
      },
    }),
    prisma.walkInEarning.findMany({
      where: { doctorId: doctor.id, status: 'RECORDED' },
      orderBy: { earningDate: 'desc' },
      take: 5000,
      include: { chamber: { select: { name: true } }, localPatient: { select: { name: true } } },
    }),
    prisma.doctorVisit.findMany({
      where: { doctorId: doctor.id },
      orderBy: { visitDate: 'desc' },
      take: 5000,
    }),
    doctor.userId
      ? prisma.doctorReferral.findFirst({
          where: { doctorId: doctor.userId },
          include: { usages: { orderBy: { createdAt: 'desc' }, take: 5000 } },
        })
      : Promise.resolve(null),
    prisma.doctorPayout.findMany({
      where: { doctorId: doctor.id },
      orderBy: { requestedAt: 'desc' },
      take: 200,
      include: { payoutMethod: { select: { methodType: true, accountNumber: true } } },
    }),
  ]);

  const rows: Row[] = [];
  const excluded = { count: 0, net: 0 };
  // Double-count guard: ek appointment-er taka ekbar-i. DoctorEarning
  // appointmentId unique holeo legacy/seed row, ar reception serial-er
  // WalkInEarning (appointmentId shoho) + pore collect-cash/complete-e
  // toiri DoctorEarning — eki appointment duibar hisabe asto, tai
  // Available/Total net-er cheye beshi dekhaito (23600/30000 vs net 11800).
  const statusRank: Record<string, number> = { PAID: 3, AVAILABLE: 2, PENDING: 1, CANCELLED: 0 };
  const earningByAppt = new Map<string, any>();
  const dedupedEarnings: any[] = [];
  let duplicateCount = 0, duplicateNet = 0;
  for (const e of dedupedEarnings) {
    if (!e.appointmentId) { dedupedEarnings.push(e); continue; }
    const prev = earningByAppt.get(e.appointmentId);
    if (!prev) { earningByAppt.set(e.appointmentId, e); dedupedEarnings.push(e); continue; }
    duplicateCount++;
    if ((statusRank[e.status] ?? 0) > (statusRank[prev.status] ?? 0)) {
      duplicateNet += num(prev.netAmount);
      dedupedEarnings[dedupedEarnings.indexOf(prev)] = e;
      earningByAppt.set(e.appointmentId, e);
    } else duplicateNet += num(e.netAmount);
  }
  const earningApptIds = new Set(earningByAppt.keys());
  const dataIssues = { zeroFee: 0, mismatch: 0 };
  const pendingBreakdown = { future: { count: 0, net: 0 }, awaiting: { count: 0, net: 0 } };

  for (const e of earningsAll as any[]) {
    const apptStatus = e.appointment?.status;
    if (e.status === 'CANCELLED' || apptStatus === 'CANCELLED' || apptStatus === 'NO_SHOW') {
      excluded.count++; excluded.net += num(e.netAmount); continue;
    }
    const bucket = e.status === 'AVAILABLE' ? 'available' : e.status === 'PAID' ? 'received' : 'pending';
    const fee = num(e.grossAmount), net = num(e.netAmount);
    // Legacy row-e gross-platformFee != net hole headline hisab milto na;
    // net-i payout-er vitti, tai commission = fee-net diye milano hoy.
    if (Math.abs(fee - num(e.platformFee) - net) > 0.01) dataIssues.mismatch++;
    if (fee === 0) dataIssues.zeroFee++;
    const apptDate = (e.appointment?.date || '').slice(0, 10);
    let note = fee === 0 ? 'ফি ৳০ — ফ্রি ভিজিট অথবা বুকিংয়ের সময় ফি সেট ছিল না; তাই আয়ও ৳০।' : '';
    if (bucket === 'pending') {
      // PENDING mane taka ekhono payout-joggo na: appointment complete /
      // cash collect holei AVAILABLE hoy (appointments/update, collect-cash).
      const why = apptDate && apptDate > today ? 'আসন্ন অ্যাপয়েন্টমেন্ট — সম্পন্ন হলে পাওয়া যাবে'
        : e.appointment?.paymentStatus && e.appointment.paymentStatus !== 'PAID' ? 'পেমেন্ট/ক্যাশ সংগ্রহ বাকি'
        : 'অ্যাপয়েন্টমেন্ট সম্পন্ন (Complete) করা বাকি';
      note = note ? note + ' ' + why : why;
      const k = apptDate && apptDate > today ? 'future' : 'awaiting';
      pendingBreakdown[k].count++; pendingBreakdown[k].net += net;
    }
    rows.push({
      id: 'earn-' + e.id,
      dateKey: apptDate || dhakaDateKey(e.createdAt),
      source: e.appointment?.slotType === 'ONLINE' ? 'VIDEO' : 'IN_PERSON',
      label: e.patient?.name || 'Patient',
      sub: e.appointment ? `${e.appointment.date} ${e.appointment.time}` : '',
      fee, commission: r2(fee - net), net,
      status: e.status, bucket, commissionDue: 0, note,
    });
  }

  for (const w of walkIns as any[]) {
    // Serial appointment-er walk-in cash DoctorEarning-eo thakle eki taka
    // duibar — DoctorEarning-i rakha hoy, walk-in duplicate bad.
    if (w.appointmentId && earningApptIds.has(w.appointmentId)) {
      duplicateCount++; duplicateNet += num(w.amount); continue;
    }
    rows.push({
      id: 'walk-' + w.id,
      dateKey: dhakaDateKey(w.earningDate),
      source: 'WALKIN',
      label: w.patientName || w.localPatient?.name || 'Walk-in patient',
      sub: [w.chamber?.name, w.serviceType, w.method].filter(Boolean).join(' · '),
      fee: num(w.amount), commission: 0, net: num(w.amount),
      status: 'RECEIVED', bucket: 'received', commissionDue: 0,
    });
  }

  for (const v of visits as any[]) {
    if (num(v.visitFee) === 0) dataIssues.zeroFee++;
    if (Math.abs(num(v.visitFee) - num(v.commissionAmount) - num(v.netIncome)) > 0.01) dataIssues.mismatch++;
    rows.push({
      id: 'visit-' + v.id,
      dateKey: dhakaDateKey(v.visitDate),
      source: 'VISIT',
      label: v.patientName || v.agentName || v.organization || 'Visit',
      sub: [v.agentName, v.organization].filter(Boolean).join(' · '),
      fee: num(v.visitFee),
      // fee-net diye commission milano (legacy mismatch-eo hisab mile);
      // due kintu record kora commissionAmount-i.
      commission: r2(num(v.visitFee) - num(v.netIncome)), net: num(v.netIncome),
      status: v.status === 'PAID' ? 'COMMISSION_PAID' : 'COMMISSION_DUE',
      bucket: 'received',
      commissionDue: v.status === 'PENDING' ? num(v.commissionAmount) : 0,
      note: num(v.visitFee) === 0 ? 'ফি ৳০ — ফ্রি ভিজিট হিসেবে রেকর্ড করা।' : undefined,
    });
  }

  for (const u of ((referral as any)?.usages || []) as any[]) {
    const paid = u.status === 'PAID';
    rows.push({
      id: 'ref-' + u.id,
      dateKey: dhakaDateKey(u.createdAt),
      source: 'REFERRAL',
      label: 'Referral commission',
      sub: `Order ৳${num(u.orderAmount).toLocaleString('en-BD')}`,
      fee: num(u.commissionAmount), commission: 0, net: num(u.commissionAmount),
      status: paid ? 'PAID' : 'PENDING',
      bucket: paid ? 'received' : 'pending', commissionDue: 0,
    });
  }

  rows.sort((a, b) => (a.dateKey < b.dateKey ? 1 : a.dateKey > b.dateKey ? -1 : 0));

  const inRange = (row: Row, r: { from: string | null; to: string }) =>
    row.dateKey <= r.to && (!r.from || row.dateKey >= r.from);
  const periods = {
    today: summarize(rows.filter((x) => inRange(x, R.today))),
    week: summarize(rows.filter((x) => inRange(x, R.week))),
    month: summarize(rows.filter((x) => inRange(x, R.month))),
    all: summarize(rows.filter((x) => inRange(x, R.all))),
  };

  // Payout hisab (all-time)
  const inFlight = payouts
    .filter((p: any) => ['REQUESTED', 'APPROVED', 'PROCESSING'].includes(p.status))
    .reduce((a: number, p: any) => a + num(p.amount), 0);
  const paidOut = payouts
    .filter((p: any) => p.status === 'COMPLETED')
    .reduce((a: number, p: any) => a + num(p.amount), 0);
  // Invariant guard: available kokhonoi net - pending - received er
  // beshi hote pare na; hole data issue flag shoho clamp.
  const availableCap = Math.max(0, r2(periods.all.net - periods.all.pending - periods.all.received));
  const availableGross = Math.min(periods.all.available, availableCap);
  const balances = {
    availableForPayout: r2(Math.max(0, availableGross - inFlight)),
    availableGross: r2(availableGross),
    payoutInFlight: r2(inFlight),
    paidOut: r2(paidOut),
    pending: periods.all.pending,
    commissionDue: periods.all.commissionDue,
    // Legacy over-request: in-flight > available hole available 0 dekhay,
    // kintu kotota beshi request hoyeche ta alada jana dorkar.
    overRequested: r2(Math.max(0, inFlight - availableGross)),
  };

  // Legacy shape (payouts page summary.available use kore) — ekhon valid
  // row diye hisab, tai A-Z page-er sathe mile.
  const validEarnings = dedupedEarnings.filter(
    (e) => e.status !== 'CANCELLED' && !['CANCELLED', 'NO_SHOW'].includes(e.appointment?.status)
  );
  const byStatus = (st: string) => validEarnings.filter((e) => e.status === st);
  const sumNet = (arr: any[]) => r2(arr.reduce((a, e) => a + num(e.netAmount), 0));
  const summary = {
    pending: { amount: sumNet(byStatus('PENDING')), count: byStatus('PENDING').length },
    available: { amount: balances.availableForPayout, count: byStatus('AVAILABLE').length },
    paid: { amount: sumNet(byStatus('PAID')), count: byStatus('PAID').length },
    lifetime: {
      gross: r2(validEarnings.reduce((a, e) => a + num(e.grossAmount), 0)),
      platformFee: r2(validEarnings.reduce((a, e) => a + num(e.platformFee), 0)),
      net: sumNet(validEarnings),
      count: validEarnings.length,
    },
  };

  const mask = (s?: string | null) => (s ? '••' + String(s).slice(-4) : null);

  // Daily chart series server-e shob row diye (ledger 1500-te truncated,
  // tai page ledger theke chart banale purono din bad porto). Chart aj
  // porjonto; masher bhabishyot pending summary-te ache, chart-e na.
  const dailyFor = (from: string, to: string) => {
    const byDay: Record<string, number> = {};
    for (const row of rows) if (row.dateKey >= from && row.dateKey <= to) byDay[row.dateKey] = (byDay[row.dateKey] || 0) + row.net;
    const out: { key: string; net: number }[] = [];
    let cur = from;
    while (cur <= to && out.length < 62) { out.push({ key: cur, net: r2(byDay[cur] || 0) }); cur = addDays(cur, 1); }
    return out;
  };
  const daily = {
    today: dailyFor(today, today),
    week: dailyFor(R.week.from!, today),
    month: dailyFor(R.month.from!, today),
    all: dailyFor(addDays(today, -29), today),
  };

  return NextResponse.json({
    success: true,
    summary,
    earnings: (earningsAll as any[]).slice(0, limit).map((e) => ({
      ...e,
      grossAmount: num(e.grossAmount), platformFee: num(e.platformFee), netAmount: num(e.netAmount),
    })),
    az: {
      today,
      ranges: R,
      periods,
      balances,
      excluded: { count: excluded.count, net: r2(excluded.net) },
      duplicatesExcluded: { count: duplicateCount, net: r2(duplicateNet) },
      dataIssues,
      pendingBreakdown: {
        future: { count: pendingBreakdown.future.count, net: r2(pendingBreakdown.future.net) },
        awaiting: { count: pendingBreakdown.awaiting.count, net: r2(pendingBreakdown.awaiting.net) },
      },
      daily,
      ledger: rows.slice(0, 1500),
      ledgerTotal: rows.length,
      ledgerTruncated: rows.length > 1500,
      doctor: {
        name: doctor.fullName || doctor.user?.name || 'Doctor',
        specialty: doctor.specialty || '',
      },
      // total* field stale hote pare — usage row thekei hisab (ledger-er sathe mile).
      referral: referral
        ? (() => {
            const us = ((referral as any).usages || []) as any[];
            const sum = (arr: any[]) => r2(arr.reduce((a, u) => a + num(u.commissionAmount), 0));
            return {
              code: (referral as any).code,
              commissionRate: num((referral as any).commissionRate),
              totalEarned: sum(us),
              totalPaid: sum(us.filter((u) => u.status === 'PAID')),
              totalPending: sum(us.filter((u) => u.status !== 'PAID')),
              totalSales: r2(us.reduce((a, u) => a + num(u.orderAmount), 0)),
              totalReferrals: us.length,
            };
          })()
        : null,
      payouts: (payouts as any[]).slice(0, 50).map((p) => ({
        id: p.id,
        payoutNumber: p.payoutNumber,
        amount: num(p.amount),
        status: p.status,
        method: p.method || p.payoutMethod?.methodType || null,
        accountMasked: mask(p.payoutMethod?.accountNumber || (p.accountInfo as any)?.accountNumber),
        requestedAt: p.requestedAt,
        completedAt: p.completedAt,
        rejectionReason: p.rejectionReason,
      })),
    },
  });
}
