import { NextResponse } from "next/server";
import { requireRole } from '@/lib/auth/guards';
import { prisma } from '@/lib/prisma';
import { dhakaDateKey } from '@/lib/tz';

// Standard shift used by the manual-entry form defaults (09:00-18:00).
const STANDARD_HOURS_PER_DAY = 9;

export async function POST(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;

  try {
    const { email, staffId, month } = await req.json().catch(() => ({} as any));
    const user = await prisma.user.findFirst({ where: { email: email || auth.user.email } });
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    // Staff users carry parentPharmacyId; owner-only lookup 404'd for them.
    let pharmacyId = (user as any).parentPharmacyId || null;
    if (!pharmacyId) {
      const pharmacy = await prisma.pharmacy.findFirst({ where: { userId: user.id } });
      pharmacyId = pharmacy?.id || null;
    }
    if (!pharmacyId) return NextResponse.json({ message: "Pharmacy not found" }, { status: 404 });
    const pharmacy = { id: pharmacyId };

    // Month format: "2026-09" (Dhaka month, not UTC)
    const targetMonth = month || dhakaDateKey(new Date()).slice(0, 7);
    const startDate = targetMonth + "-01";
    const endDate = targetMonth + "-31";

    const where: any = {
      pharmacyId: pharmacy.id,
      date: { gte: startDate, lte: endDate },
    };
    if (staffId) where.userId = staffId;

    const attendances = await prisma.attendance.findMany({
      where,
      orderBy: { checkInTime: "asc" },
    });

    // Get all staff
    const staffList = (await prisma.user.findMany({
      where: { parentPharmacyId: pharmacy.id },
      select: { id: true, name: true, staffRole: true, isActive: true },
      orderBy: { name: "asc" },
    })).filter((s: any) => s.isActive !== false);

    // Group by staff
    const byStaff: any = {};
    for (const s of staffList) {
      byStaff[s.id] = {
        staff: s,
        present: 0,
        late: 0,
        absent: 0,
        totalHours: 0,
        days: [],
      };
    }

    for (const att of attendances) {
      if (!byStaff[att.userId]) continue;
      if (att.status === "LATE") byStaff[att.userId].late++;
      else byStaff[att.userId].present++;
      // Derive hours from check-in/out when totalHours was never stored.
      const storedHours = Number(att.totalHours || 0);
      const inMs = att.checkInTime ? new Date(att.checkInTime).getTime() : NaN;
      const outMs = att.checkOutTime ? new Date(att.checkOutTime).getTime() : NaN;
      const derivedHours = storedHours > 0 ? storedHours
        : Number.isFinite(inMs) && Number.isFinite(outMs) && outMs > inMs ? (outMs - inMs) / 3600000 : 0;
      byStaff[att.userId].totalHours += derivedHours;
      byStaff[att.userId].days.push({
        date: att.date,
        checkIn: att.checkInTime,
        checkOut: att.checkOutTime,
        hours: att.totalHours,
        status: att.status,
      });
    }

    // Count working days in month
    const [year, mon] = targetMonth.split("-");
    const daysInMonth = new Date(parseInt(year), parseInt(mon), 0).getDate();

    // Payroll pro-rata consistency: current month counts elapsed Dhaka days only
    // (future days are not absent). No attendance records at all => derived
    // present = elapsed days, exactly like derived payroll (17/31 on 17 Dec).
    const dhakaNow = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Dhaka" }));
    const isCurrent = parseInt(year) === dhakaNow.getFullYear() && parseInt(mon) === dhakaNow.getMonth() + 1;
    const isPast = parseInt(year) < dhakaNow.getFullYear() || (parseInt(year) === dhakaNow.getFullYear() && parseInt(mon) < dhakaNow.getMonth() + 1);
    const elapsedDays = isCurrent ? dhakaNow.getDate() : isPast ? daysInMonth : 0;
    for (const sid of Object.keys(byStaff)) {
      const recorded = byStaff[sid].present + byStaff[sid].late;
      byStaff[sid].derived = recorded === 0 && elapsedDays > 0;
      if (byStaff[sid].derived) {
        byStaff[sid].present = elapsedDays;
        // Derived present days carry derived hours (standard shift),
        // labelled in the UI — present 17 with 0.0h contradicted payroll.
        byStaff[sid].totalHours = Math.round(elapsedDays * STANDARD_HOURS_PER_DAY * 100) / 100;
        byStaff[sid].hoursDerived = true;
        byStaff[sid].standardHoursPerDay = STANDARD_HOURS_PER_DAY;
      }
      byStaff[sid].totalHours = Math.round(byStaff[sid].totalHours * 100) / 100;
      byStaff[sid].absent = Math.max(0, elapsedDays - (byStaff[sid].present + byStaff[sid].late));
      byStaff[sid].workingDays = daysInMonth;
      byStaff[sid].elapsedDays = elapsedDays;
    }

    return NextResponse.json({
      report: Object.values(byStaff),
      month: targetMonth,
      workingDays: daysInMonth,
    }, { status: 200 });
  } catch (error) {
    console.error("Monthly report error:", error);
    return NextResponse.json({ message: "Error", error: String(error) }, { status: 500 });
  }
}
