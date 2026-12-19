import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";

// Branch CRUD — the missing piece: DiagnosticBranch model existed (main branch
// auto-created at registration) but nothing could add/edit a second branch.
// Owner writes (diagCtx(true)); staff read only their own branch.
const body = z.object({
  id: z.string().optional(),
  name: z.string().min(2).max(120),
  code: z.string().max(20).optional().nullable(),
  address: z.string().max(300).optional().nullable(),
  city: z.string().max(80).optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  isMain: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  const c: any = await diagCtx(false);
  if (c.error) return c.error;
  const scope = c.staff?.branchId ? { id: c.staff.branchId } : {};
  const branches = await prisma.diagnosticBranch.findMany({
    where: { diagnosticId: c.diagnostic.id, ...scope },
    orderBy: [{ isMain: "desc" }, { name: "asc" }],
  });
  return NextResponse.json({ success: true, branches });
}

export async function POST(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const parsed = body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: "Branch name required" }, { status: 400 });
  const d = parsed.data;
  const branch = await prisma.$transaction(async (tx: any) => {
    if (d.isMain) await tx.diagnosticBranch.updateMany({ where: { diagnosticId: c.diagnostic.id }, data: { isMain: false } });
    return tx.diagnosticBranch.create({
      data: { diagnosticId: c.diagnostic.id, name: d.name, code: d.code || null, address: d.address || null, city: d.city || null, phone: d.phone || null, isMain: !!d.isMain, isActive: d.isActive ?? true },
    });
  });
  return NextResponse.json({ success: true, branch }, { status: 201 });
}

export async function PATCH(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const parsed = body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success || !parsed.data.id) return NextResponse.json({ message: "Branch id + name required" }, { status: 400 });
  const d = parsed.data;
  const own = await prisma.diagnosticBranch.findFirst({ where: { id: d.id, diagnosticId: c.diagnostic.id }, select: { id: true, isMain: true } });
  if (!own) return NextResponse.json({ message: "Branch not found" }, { status: 404 });
  if (own.isMain && d.isActive === false) return NextResponse.json({ message: "Main branch off kora jabe na" }, { status: 400 });
  const branch = await prisma.$transaction(async (tx: any) => {
    if (d.isMain) await tx.diagnosticBranch.updateMany({ where: { diagnosticId: c.diagnostic.id }, data: { isMain: false } });
    return tx.diagnosticBranch.update({
      where: { id: d.id },
      data: { name: d.name, code: d.code ?? undefined, address: d.address ?? undefined, city: d.city ?? undefined, phone: d.phone ?? undefined, isMain: d.isMain ?? undefined, isActive: d.isActive ?? undefined },
    });
  });
  return NextResponse.json({ success: true, branch });
}
