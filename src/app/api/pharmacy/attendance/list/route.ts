import { NextResponse } from "next/server";
import { requireRole } from '@/lib/auth/guards';
import { prisma } from '@/lib/prisma';
import { dhakaDateKey } from '@/lib/tz';

const r2 = (v: number) => Math.round(v * 100) / 100;

export async function POST(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;

  try {
    const { email, date } = await req.json().catch(() => ({} as any));
    const user = await prisma.user.findFirst({ where: { email: email || auth.user.email } });
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    // Staff users carry parentPharmacyId; owner-only lookup 404'd for them
    // and the page rendered an empty "No staff added yet" list.
    let pharmacyId = (user as any).parentPharmacyId || null;
    if (!pharmacyId) {
      const pharmacy = await prisma.pharmacy.findFirst({ where: { userId: user.id } });
      pharmacyId = pharmacy?.id || null;
    }
    if (!pharmacyId) return NextResponse.json({ message: "Pharmacy not found" }, { status: 404 });

    // Dhaka calendar date, not UTC: before 06:00 Dhaka the UTC date is
    // still yesterday, so "today" showed yesterday's (empty) list.
    const today = dhakaDateKey(new Date());
    const targetDate = date || today;
    const isToday = targetDate === today;

    const staffList = (await prisma.user.findMany({
      where: { parentPharmacyId: pharmacyId },
      select: { id: true, name: true, phone: true, staffRole: true, isActive: true },
      orderBy: { name: "asc" },
    })).filter((s: any) => s.isActive !== false);

    const attendances = await prisma.attendance.findMany({
      where: { pharmacyId, date: targetDate },
      orderBy: { checkInTime: "desc" },
    });

    const now = Date.now();
    const records = staffList.map((s: any) => {
      const att: any = attendances.find((a: any) => a.userId === s.id) || null;
      let attendance = null;
      if (att) {
        // Hours are derived when not stored: checkout-checkin, or
        // hours-so-far for someone still working today. The page used to
        // show "--" for both cases.
        const stored = Number(att.totalHours || 0);
        const inMs = att.checkInTime ? new Date(att.checkInTime).getTime() : NaN;
        const outMs = att.checkOutTime ? new Date(att.checkOutTime).getTime() : NaN;
        let hours = stored;
        let hoursDerived = false;
        if (!(hours > 0) && Number.isFinite(inMs)) {
          const endMs = Number.isFinite(outMs) ? outMs : isToday ? now : NaN;
          if (Number.isFinite(endMs) && endMs > inMs) {
            hours = r2((endMs - inMs) / 3600000);
            hoursDerived = true;
          }
        }
        attendance = { ...att, totalHours: hours > 0 ? hours : null, hoursDerived };
      }
      return {
        staff: s,
        attendance,
        // No record today/future = not checked in YET, not absent. Absent
        // is only true once the day is over; marking everyone absent every
        // morning contradicted the monthly/payroll derived present days.
        status: att ? (att.checkOutTime ? "COMPLETED" : "WORKING") : targetDate < today ? "ABSENT" : "NOT_CHECKED_IN",
      };
    });

    const summary = {
      total: records.length,
      present: records.filter((r) => r.status === "WORKING").length,
      completed: records.filter((r) => r.status === "COMPLETED").length,
      late: records.filter((r) => r.attendance?.status === "LATE").length,
      absent: records.filter((r) => r.status === "ABSENT").length,
      notCheckedIn: records.filter((r) => r.status === "NOT_CHECKED_IN").length,
    };

    return NextResponse.json({ records, summary, date: targetDate, today, isToday }, { status: 200 });
  } catch (error) {
    console.error("Attendance list error:", error);
    return NextResponse.json({ message: "Error", error: String(error) }, { status: 500 });
  }
}
