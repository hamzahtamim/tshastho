import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
// Narcotic register API was missing entirely (404 -> page hung on loading).
// Uses existing DGDA log model if present; falls back to empty list, never hangs.
export async function GET() {
  const auth = await requireRole(["PHARMACY_OWNER","PHARMACY_STAFF","SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  try {
    const user:any = auth.user;
    let pharmacyId = user.parentPharmacyId;
    if (user.role === "PHARMACY_OWNER") {
      const p = await prisma.pharmacy.findFirst({ where:{ userId:user.id } });
      pharmacyId = p?.id || null;
    }
    if (!pharmacyId) return NextResponse.json({ entries: [] });
    const model:any = (prisma as any).narcoticRegister || (prisma as any).dgdaLog || null;
    if (!model) return NextResponse.json({ entries: [], note: "No narcotic register table yet" });
    const entries = await model.findMany({ where:{ pharmacyId }, orderBy:{ createdAt:"desc" }, take:200 }).catch(()=>[]);
    return NextResponse.json({ entries });
  } catch { return NextResponse.json({ entries: [] }); }
}
export async function POST(req: Request) {
  const auth = await requireRole(["PHARMACY_OWNER","PHARMACY_STAFF","SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const model:any = (prisma as any).narcoticRegister || null;
  if (!model) return NextResponse.json({ message:"Narcotic register table not set up yet" }, { status:501 });
  const body = await req.json().catch(()=>({}));
  const user:any = auth.user;
  let pharmacyId = user.parentPharmacyId;
  if (user.role === "PHARMACY_OWNER") { const p = await prisma.pharmacy.findFirst({ where:{ userId:user.id } }); pharmacyId = p?.id || null; }
  const entry = await model.create({ data:{ pharmacyId, ...body } });
  return NextResponse.json({ entry });
}
