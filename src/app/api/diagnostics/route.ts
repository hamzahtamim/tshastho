import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cleanDiagName, cleanDiagTagline, cleanDiagAddress } from "@/lib/diagnostic-view";

export async function GET() {
  const list = await prisma.diagnostic.findMany({
    where: { user: { status: "APPROVED" } },
    select: {
      id: true, centerName: true, logo: true, tagline: true, address: true, area: true, city: true,
      phone: true, isOpen: true, openTime: true, closeTime: true, homeCollection: true,
      _count: { select: { tests: true, packages: true } },
    },
    orderBy: { centerName: "asc" },
    take: 200,
  });
  // Display cleanup only (stored data untouched): "Haij diagonstic" / "realeble" /
  // "Dhaka,Dhaka" must not reach public surfaces that consume this API.
  const centers = list.map((c) => ({ ...c, centerName: cleanDiagName(c.centerName) || "Diagnostic Center", tagline: cleanDiagTagline(c.tagline), address: cleanDiagAddress(c.address), area: c.area ? cleanDiagName(c.area) : c.area, city: cleanDiagName(c.city) }));
  return NextResponse.json({ success: true, centers });
}
