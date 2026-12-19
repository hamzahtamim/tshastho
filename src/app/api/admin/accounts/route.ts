import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";

// Super Admin Account Control V2
// Covers: doctor, blood bank owner/admin, blood donor, hospital admin,
// ambulance provider, home care provider, pharmacy owner, diagnostic owner, customer.
// Actions: run | hold | restrict | suspend | delete  (reason required except run)
// No schema change: user state uses AccountStatus + isActive + reason prefix,
// provider state uses their String status, donor uses suspended/isAvailable.

const USER_ROLES = [
  "DOCTOR",
  "BLOOD_BANK_OWNER",
  "BLOOD_BANK_ADMIN",
  "HOSPITAL_ADMIN",
  "AMBULANCE_PROVIDER",
  "PHARMACY_OWNER",
  "DIAGNOSTIC_OWNER",
  "CUSTOMER",
] as const;

const ACTIONS = ["run", "hold", "restrict", "suspend", "delete"] as const;
type Action = (typeof ACTIONS)[number];

function userState(u: { status: string; isActive: boolean; rejectReason: string | null }) {
  if (u.status === "SUSPENDED") return "SUSPENDED";
  if (u.status === "REJECTED") return "REJECTED";
  if (u.status === "PENDING") return u.rejectReason?.startsWith("[HOLD]") ? "HOLD" : "PENDING";
  if (u.status === "APPROVED" && !u.isActive)
    return u.rejectReason?.startsWith("[RESTRICTED]") ? "RESTRICTED" : "INACTIVE";
  return "RUNNING";
}

export async function GET(req: Request) {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const u = new URL(req.url);
  const q = (u.searchParams.get("q") || "").trim();
  const type = u.searchParams.get("type") || "ALL";
  const state = u.searchParams.get("state") || "ALL";
  const page = Math.max(1, Number(u.searchParams.get("page") || 1));
  const take = 50;
  const skip = (page - 1) * take;

  const wantUsers = !["AMBULANCE", "HOMECARE", "DONOR"].includes(type);
  const wantDonors = type === "ALL" || type === "DONOR";
  const wantAmb = type === "ALL" || type === "AMBULANCE";
  const wantHome = type === "ALL" || type === "HOMECARE";

  const userWhere: any = { role: { in: [...USER_ROLES] } };
  if (type !== "ALL" && wantUsers) userWhere.role = type;
  if (q)
    userWhere.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } },
    ];

  const [users, donors, ambulance, homeCare, audit] = await Promise.all([
    wantUsers
      ? prisma.user.findMany({
          where: userWhere,
          orderBy: { createdAt: "desc" },
          take: 500,
          select: {
            id: true, name: true, email: true, phone: true, role: true,
            status: true, isActive: true, isVerified: true, rejectReason: true,
            createdAt: true,
            bloodDonor: { select: { id: true, bloodGroup: true, district: true } },
          },
        })
      : Promise.resolve([]),
    wantDonors
      ? prisma.bloodDonor.findMany({
          where: q
            ? { OR: [
                { district: { contains: q, mode: "insensitive" } },
                { user: { OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { email: { contains: q, mode: "insensitive" } },
                  { phone: { contains: q } },
                ] } },
              ] }
            : {},
          orderBy: { createdAt: "desc" },
          take: 500,
          select: {
            id: true, bloodGroup: true, district: true, isAvailable: true,
            suspended: true, suspendedReason: true, totalDonations: true, createdAt: true,
            user: { select: { id: true, name: true, email: true, phone: true } },
          },
        })
      : Promise.resolve([]),
    wantAmb
      ? prisma.ambulanceProvider.findMany({
          where: q
            ? { OR: [
                { name: { contains: q, mode: "insensitive" } },
                { ownerName: { contains: q, mode: "insensitive" } },
                { phone: { contains: q } },
                { district: { contains: q, mode: "insensitive" } },
              ] }
            : {},
          orderBy: { createdAt: "desc" },
          take: 500,
        }).catch(() => [])
      : Promise.resolve([]),
    wantHome
      ? prisma.homeCareProvider.findMany({
          where: q
            ? { OR: [
                { name: { contains: q, mode: "insensitive" } },
                { phone: { contains: q } },
                { district: { contains: q, mode: "insensitive" } },
              ] }
            : {},
          orderBy: { createdAt: "desc" },
          take: 500,
        }).catch(() => [])
      : Promise.resolve([]),
    prisma.auditLog.findMany({
      where: { action: { startsWith: "ADMIN_ACCOUNT_" } },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, action: true, resource: true, resourceId: true, details: true, createdAt: true, user: { select: { name: true, email: true } } },
    }).catch(() => []),
  ]);

  let items: any[] = [
    ...users.map((x: any) => ({
      kind: "user", id: x.id, type: x.role,
      title: x.name || x.email, subtitle: `${x.email}${x.phone ? " · " + x.phone : ""}`,
      state: userState(x), reason: x.rejectReason, verified: x.isVerified,
      createdAt: x.createdAt,
      extra: x.bloodDonor ? `🩸 Donor ${x.bloodDonor.bloodGroup} · ${x.bloodDonor.district}` : "",
    })),
    ...donors.map((x: any) => ({
      kind: "donor", id: x.id, type: "DONOR",
      title: x.user?.name || x.user?.email || "Blood Donor",
      subtitle: `${x.user?.email || ""}${x.user?.phone ? " · " + x.user.phone : ""}`,
      state: x.suspended ? "SUSPENDED" : x.isAvailable ? "RUNNING" : "HOLD",
      reason: x.suspendedReason, verified: true, createdAt: x.createdAt,
      extra: `🩸 ${x.bloodGroup} · ${x.district} · ${x.totalDonations} donation`,
    })),
    ...(ambulance as any[]).map((x: any) => ({
      kind: "ambulance", id: x.id, type: "AMBULANCE",
      title: x.name, subtitle: `${x.ownerName || ""} ${x.phone} · ${x.district}`.trim(),
      state: x.status === "APPROVED" ? "RUNNING" : x.status,
      reason: null, verified: !!x.verifiedAt, createdAt: x.createdAt, extra: "🚑 Ambulance provider",
    })),
    ...(homeCare as any[]).map((x: any) => ({
      kind: "homecare", id: x.id, type: "HOMECARE",
      title: x.name, subtitle: `${x.phone} · ${x.district}${x.upazila ? ", " + x.upazila : ""}`,
      state: x.status === "APPROVED" ? (x.isOnline ? "RUNNING" : "APPROVED · OFFLINE") : x.status,
      reason: x.statusReason, verified: !!x.verifiedAt, createdAt: x.createdAt,
      extra: `🏠 Home care · ${x.role}`,
    })),
  ];

  const counts: Record<string, number> = {};
  for (const i of items) counts[i.state] = (counts[i.state] || 0) + 1;
  if (state !== "ALL") items = items.filter((i) => i.state === state);
  const total = items.length;
  items = items.slice(skip, skip + take);

  return NextResponse.json({ items, total, page, take, counts, audit });
}

export async function POST(req: Request) {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const adminId = (auth as any).user?.id as string | undefined;

  const b = await req.json().catch(() => null);
  const kind = b?.kind as string;
  const id = b?.id as string;
  const action = b?.action as Action;
  const reason = String(b?.reason || "").trim();

  if (!["user", "donor", "ambulance", "homecare"].includes(kind) || !id || !ACTIONS.includes(action))
    return NextResponse.json({ error: "kind/id/action thik nai" }, { status: 400 });
  if (action !== "run" && reason.length < 3)
    return NextResponse.json({ error: "Karon likhte hobe (kompokkhe 3 okkhor)" }, { status: 400 });
  if (action === "delete" && b?.confirm !== "DELETE")
    return NextResponse.json({ error: "Delete confirm korte DELETE likhun" }, { status: 400 });

  try {
    let label = "";
    if (kind === "user") {
      const target = await prisma.user.findUnique({
        where: { id },
        select: { id: true, role: true, email: true, name: true },
      });
      if (!target) return NextResponse.json({ error: "Account pawa jayni" }, { status: 404 });
      if (target.role === "SUPER_ADMIN")
        return NextResponse.json({ error: "Super Admin account ekhan theke change/delete kora jabe na" }, { status: 403 });
      if (adminId && target.id === adminId)
        return NextResponse.json({ error: "Nijer account nije bondho/delete kora jabe na" }, { status: 403 });
      label = `${target.role} ${target.email}`;

      if (action === "delete") {
        await prisma.user.delete({ where: { id } });
      } else {
        const data: any =
          action === "run"
            ? { status: "APPROVED", isActive: true, rejectReason: null }
            : action === "suspend"
              ? { status: "SUSPENDED", isActive: false, rejectReason: `[SUSPENDED] ${reason}` }
              : action === "hold"
                ? { status: "PENDING", isActive: false, rejectReason: `[HOLD] ${reason}` }
                : { status: "APPROVED", isActive: false, rejectReason: `[RESTRICTED] ${reason}` };
        await prisma.user.update({ where: { id }, data });
        if (action !== "run")
          await prisma.session.deleteMany({ where: { userId: id } }).catch(() => null);
      }
    } else if (kind === "donor") {
      const target = await prisma.bloodDonor.findUnique({
        where: { id },
        select: { id: true, user: { select: { email: true } } },
      });
      if (!target) return NextResponse.json({ error: "Donor pawa jayni" }, { status: 404 });
      label = `DONOR ${target.user?.email || id}`;
      if (action === "delete") await prisma.bloodDonor.delete({ where: { id } });
      else if (action === "run")
        await prisma.bloodDonor.update({
          where: { id },
          data: { suspended: false, suspendedReason: null, isAvailable: true },
        });
      else
        await prisma.bloodDonor.update({
          where: { id },
          data: {
            suspended: action === "suspend" || action === "restrict",
            suspendedReason: `[${action.toUpperCase()}] ${reason}`,
            isAvailable: false,
          },
        });
    } else if (kind === "ambulance") {
      const target = await prisma.ambulanceProvider.findUnique({ where: { id } });
      if (!target) return NextResponse.json({ error: "Ambulance provider pawa jayni" }, { status: 404 });
      label = `AMBULANCE ${target.name} ${target.phone}`;
      if (action === "delete") {
        await prisma.ambulanceVehicle
          .updateMany({ where: { providerId: id }, data: { providerId: null, isOnline: false, isActive: false } })
          .catch(() => null);
        await prisma.ambulanceProvider.delete({ where: { id } });
      } else {
        const status =
          action === "run" ? "APPROVED" : action === "suspend" ? "SUSPENDED" : action === "hold" ? "HOLD" : "RESTRICTED";
        await prisma.ambulanceProvider.update({ where: { id }, data: { status } });
        if (action !== "run")
          await prisma.ambulanceVehicle
            .updateMany({ where: { providerId: id }, data: { isOnline: false } })
            .catch(() => null);
      }
    } else {
      const target = await prisma.homeCareProvider.findUnique({ where: { id } });
      if (!target) return NextResponse.json({ error: "Home care provider pawa jayni" }, { status: 404 });
      label = `HOMECARE ${target.name} ${target.phone}`;
      if (action === "delete") await prisma.homeCareProvider.delete({ where: { id } });
      else {
        const status =
          action === "run" ? "APPROVED" : action === "suspend" ? "SUSPENDED" : action === "hold" ? "HOLD" : "RESTRICTED";
        await prisma.homeCareProvider.update({
          where: { id },
          data: { status, isOnline: false, statusReason: action === "run" ? null : `[${action.toUpperCase()}] ${reason}` },
        });
      }
    }

    await prisma.auditLog
      .create({
        data: {
          userId: adminId || null,
          action: `ADMIN_ACCOUNT_${action.toUpperCase()}`,
          resource: kind,
          resourceId: id,
          details: { label, reason: reason || null },
        },
      })
      .catch(() => null);

    return NextResponse.json({ ok: true, label });
  } catch (e: any) {
    if (e?.code === "P2003" || e?.code === "P2014")
      return NextResponse.json(
        { error: "Ei account-e order/appointment/report jora ache, tai direct delete hobe na. Age Suspend kore rakhun — data noshto hobe na." },
        { status: 409 }
      );
    return NextResponse.json({ error: e?.message || "failed" }, { status: 500 });
  }
}
