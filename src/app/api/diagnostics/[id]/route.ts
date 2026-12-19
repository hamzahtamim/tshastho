import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cleanDiagName, cleanDiagTagline, cleanDiagAddress } from "@/lib/diagnostic-view";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await prisma.diagnostic.findFirst({
    where: { id, user: { status: "APPROVED" } },
    select: {
      id: true, centerName: true, logo: true, tagline: true, address: true, area: true, city: true,
      phone: true, email: true, website: true, isOpen: true, openTime: true, closeTime: true, homeCollection: true,
      branches: { where: { isActive: true }, select: { id: true, name: true, address: true, city: true, phone: true, isMain: true } },
      tests: {
        where: { isActive: true },
        select: { id: true, code: true, name: true, price: true, sampleType: true, fastingRequired: true, instructions: true, reportingHours: true, homeCollection: true },
        orderBy: { name: "asc" },
      },
      packages: {
        where: { isActive: true },
        select: { id: true, name: true, description: true, price: true, items: { select: { test: { select: { id: true, name: true, price: true } } } } },
      },
    },
  });
  if (!d) return NextResponse.json({ message: "Center paowa jayni" }, { status: 404 });
  const center = { ...d, centerName: cleanDiagName(d.centerName) || "Diagnostic Center", tagline: cleanDiagTagline(d.tagline), address: cleanDiagAddress(d.address), area: d.area ? cleanDiagName(d.area) : d.area, city: cleanDiagName(d.city),
    branches: d.branches.map((b) => ({ ...b, name: cleanDiagName(b.name), address: cleanDiagAddress(b.address) || null, city: b.city ? cleanDiagName(b.city) : b.city })) };
  return NextResponse.json({ success: true, center });
}
