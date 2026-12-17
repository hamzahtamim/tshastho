import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Generic pharmacy HR endpoint. ?module=roster|leave|appraisal|recruitment|
// candidates|biometric|gratuity|onboarding|notices|assets|training|policy
const MODELS: Record<string, string> = {
  roster: "pharmacyRoster", leave: "pharmacyLeave", appraisal: "pharmacyAppraisal",
  recruitment: "pharmacyJobOpening", candidates: "pharmacyCandidate",
  biometric: "pharmacyBiometricMap", gratuity: "pharmacyGratuity",
  onboarding: "pharmacyOnboardingItem", notices: "pharmacyNotice",
  assets: "pharmacyAsset", training: "pharmacyTraining", policy: "pharmacyPolicy",
};

async function pharmacyIdFor(email?: string | null) {
  if (!email) return null;
  const user: any = await (prisma as any).user.findFirst({ where: { email } });
  if (!user) return null;
  if (user.parentPharmacyId) return user.parentPharmacyId;
  const pharmacy: any = await (prisma as any).pharmacy.findFirst({ where: { userId: user.id } });
  return pharmacy?.id ?? null;
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const model = MODELS[sp.get("module") || ""];
  if (!model) return NextResponse.json({ message: "Unknown module" }, { status: 400 });
  const pharmacyId = await pharmacyIdFor(sp.get("email"));
  if (!pharmacyId) return NextResponse.json({ rows: [] });
  try {
    const rows = await (prisma as any)[model].findMany({
      where: { pharmacyId }, orderBy: { createdAt: "desc" }, take: 200,
    });
    return NextResponse.json({ rows });
  } catch {
    return NextResponse.json({ rows: [], setup: "Run prisma generate + db push" });
  }
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const model = MODELS[body.module || ""];
  if (!model) return NextResponse.json({ message: "Unknown module" }, { status: 400 });
  const pharmacyId = await pharmacyIdFor(body.email);
  if (!pharmacyId) return NextResponse.json({ message: "Pharmacy not found" }, { status: 404 });
  const { module: _m, email: _e, ...data } = body;
  try {
    const row = await (prisma as any)[model].create({ data: { ...data, pharmacyId } });
    return NextResponse.json({ row });
  } catch (e: any) {
    return NextResponse.json({ message: String(e?.message || e) }, { status: 500 });
  }
}
