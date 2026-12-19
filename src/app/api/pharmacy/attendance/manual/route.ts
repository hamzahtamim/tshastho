import { NextResponse } from "next/server";
import { requireRole } from '@/lib/auth/guards';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;

  try {
    const { email, staffId, date, checkInTime, checkOutTime, status, note } = await req.json();

    const requester = await prisma.user.findFirst({ where: { email } });
    if (requester && requester.role !== "PHARMACY_OWNER" && requester.role !== "SUPER_ADMIN") {
      const reqPerms = (requester.permissions as string[]) || [];
      if (!reqPerms.includes("manage_staff") && !reqPerms.includes("view_attendance")) {
        return NextResponse.json({ message: "❌ No permission for manual entry" }, { status: 403 });
      }
    }
    const user = await prisma.user.findFirst({ where: { email } });
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    let pharmacyId = (user as any).parentPharmacyId || null;
    if (!pharmacyId) {
      const found = await prisma.pharmacy.findFirst({ where: { userId: user.id } });
      pharmacyId = found?.id || null;
    }
    if (!pharmacyId) return NextResponse.json({ message: "Pharmacy not found" }, { status: 404 });
    const pharmacy = { id: pharmacyId };

    // Check duplicate
    const existing = await prisma.attendance.findFirst({
      where: { userId: staffId, date },
    });
    if (existing) {
      await prisma.attendance.delete({ where: { id: existing.id } });
    }

    // Combine date + time as Dhaka wall clock (+06:00); a bare local-time
    // parse on a UTC server stored 09:00 as 15:00 Dhaka.
    const hhmm = (t: string) => String(t).slice(0, 5);
    const checkInDateTime = new Date(`${date}T${hhmm(checkInTime)}:00+06:00`);
    let checkOutDateTime = null;
    let totalHours: any = null;

    if (checkOutTime) {
      checkOutDateTime = new Date(`${date}T${hhmm(checkOutTime)}:00+06:00`);
      const hrs = (checkOutDateTime.getTime() - checkInDateTime.getTime()) / (1000 * 60 * 60);
      totalHours = hrs.toFixed(2);
    }

    const attendance = await prisma.attendance.create({
      data: {
        userId: staffId,
        pharmacyId: pharmacy.id,
        date,
        checkInTime: checkInDateTime,
        checkOutTime: checkOutDateTime,
        totalHours,
        status: status || "PRESENT",
        note: note || null,
      },
    });

    return NextResponse.json({ message: "Manual entry saved ✅", attendance }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ message: "Error", error: String(error) }, { status: 500 });
  }
}
