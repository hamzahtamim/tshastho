import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

export async function GET() {
  const c = await diagCtx();
  if (c.error) return c.error;
  const d: any = c.diagnostic;
  return NextResponse.json({
    success: true,
    center: { id: d.id, name: d.centerName, address: d.address, city: d.city, phone: d.phone, logo: d.logo || null, memoPolicy: (d.metadata as any)?.memoPolicy, reportPrefs: (d.metadata as any)?.reportPrefs || null, memoPrefs: (d.metadata as any)?.memoPrefs || null || null },
  });
}

const schema = z.object({
  logo: z.string().trim().max(600).nullable().optional(),
  memoPolicy: z.string().max(1200).nullable().optional(),
  reportHdr: z.enum(["full", "compact", "none"]).optional(),
  reportGap: z.number().min(0).max(80).optional(),
  reportPg: z.boolean().optional(),
  memoLogo: z.boolean().optional(),
  memoHolo: z.boolean().optional(),
  memoRooms: z.record(z.string(), z.string().max(30)).optional(),
  reason: z.string().optional(),
});

export async function PATCH(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });

  const before: any = c.diagnostic;
  const data: any = {};
  const changes: any[] = [];
  const out: any = { success: true };

  if (parsed.data.logo !== undefined) {
    const logo = parsed.data.logo || null;
    if (logo && !/^https?:\/\//i.test(logo)) return NextResponse.json({ message: "Invalid logo URL" }, { status: 400 });
    data.logo = logo;
    out.logo = logo;
    if ((before.logo || null) !== logo) {
      changes.push({ field: "Center logo", from: before.logo ? "uploaded" : null, to: logo ? (before.logo ? "changed" : "uploaded") : "removed" });
    }
  }

  if (parsed.data.memoPolicy !== undefined) {
    const policy = (parsed.data.memoPolicy || "").trim() || null;
    const meta: any = before.metadata && typeof before.metadata === "object" ? { ...before.metadata } : {};
    const old = meta.memoPolicy || null;
    if (policy) meta.memoPolicy = policy; else delete meta.memoPolicy;
    data.metadata = meta;
    out.memoPolicy = policy;
    if (old !== policy) {
      changes.push({ field: "Memo policy", from: old ? "custom" : "default", to: policy ? "updated" : "reset to default" });
    }
  }

  if (parsed.data.reportHdr !== undefined || parsed.data.reportGap !== undefined || parsed.data.reportPg !== undefined) {
    const base: any = data.metadata || (before.metadata && typeof before.metadata === "object" ? { ...before.metadata } : {});
    const oldP = base.reportPrefs || {};
    const nextP: any = { ...oldP };
    if (parsed.data.reportHdr !== undefined) nextP.hdr = parsed.data.reportHdr;
    if (parsed.data.reportGap !== undefined) nextP.gap = parsed.data.reportGap;
    if (parsed.data.reportPg !== undefined) nextP.pg = parsed.data.reportPg;
    base.reportPrefs = nextP;
    data.metadata = base;
    out.reportPrefs = nextP;
    if (JSON.stringify(oldP) !== JSON.stringify(nextP)) {
      changes.push({ field: "Report layout", from: oldP.hdr ? "custom" : "default", to: "updated" });
    }
  }

  if (parsed.data.memoLogo !== undefined || parsed.data.memoHolo !== undefined || parsed.data.memoRooms !== undefined) {
    const base: any = data.metadata || (before.metadata && typeof before.metadata === "object" ? { ...before.metadata } : {});
    const oldM = base.memoPrefs || {};
    const nextM: any = { ...oldM };
    if (parsed.data.memoLogo !== undefined) nextM.logo = parsed.data.memoLogo;
    if (parsed.data.memoHolo !== undefined) nextM.holo = parsed.data.memoHolo;
    if (parsed.data.memoRooms !== undefined) nextM.rooms = parsed.data.memoRooms;
    base.memoPrefs = nextM;
    data.metadata = base;
    out.memoPrefs = nextM;
    if (JSON.stringify(oldM) !== JSON.stringify(nextM)) {
      changes.push({ field: "Memo layout", from: "previous", to: "updated" });
    }
  }

  if (Object.keys(data).length) {
    await prisma.diagnostic.update({ where: { id: before.id }, data: data as any });
  }
  if (changes.length) {
    await writeAudit(prisma, {
      diagnosticId: before.id, entity: "CENTER", entityId: before.id, entityLabel: before.centerName,
      action: "UPDATE", reason: parsed.data.reason || null, user: c.user,
      changes,
    });
  }
  return NextResponse.json(out);
}
