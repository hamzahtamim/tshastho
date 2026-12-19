import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { z } from 'zod';
import { HOSPITAL_TYPES } from '@/lib/hospital-constants';
import { getClientIp, logHospitalAudit } from '@/lib/hospital-access';

const STATUSES = ['ALL', 'DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'] as const;
type Status = (typeof STATUSES)[number];

export async function GET(req: Request) {
  const { error } = await requireRole(['SUPER_ADMIN']);
  if (error) return error;

  const status = new URL(req.url).searchParams.get('status') ?? 'ALL';
  if (!STATUSES.includes(status as Status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  const hospitals = await prisma.hospital.findMany({
    where: { ...(status === 'ALL' ? {} : { status: status as Exclude<Status, 'ALL'> }), deletedAt: null },
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      id: true,
      slug: true,
      isListing: true,
      name: true,
      nameBn: true,
      type: true,
      licenseNo: true,
      registrationNo: true,
      licenseDocUrl: true,
      phone: true,
      email: true,
      status: true,
      rejectionReason: true,
      createdAt: true,
      branches: { select: { id: true, name: true, city: true, address: true, isMain: true } },
      members: {
        where: { role: 'OWNER' },
        select: { user: { select: { id: true, name: true, email: true, phone: true } } },
      },
    },
  });

  const grouped = await prisma.hospital.groupBy({ by: ['status'], where: { deletedAt: null }, _count: { _all: true } });
  const counts: Record<string, number> = { ALL: 0 };
  for (const g of grouped) { counts[g.status] = g._count._all; counts.ALL += g._count._all; }
  return NextResponse.json({ hospitals, counts });
}

const opt = (n: number) => z.string().trim().max(n).optional();
const createSchema = z
  .object({
    name: z.string().trim().min(2).max(150),
    nameBn: opt(150),
    type: z.string().refine((v) => (HOSPITAL_TYPES as readonly string[]).includes(v), 'Invalid hospital type'),
    about: opt(2000),
    phone: opt(20),
    emergencyPhone: opt(20),
    email: z.string().trim().email().max(120).optional(),
    website: z.string().trim().max(200).regex(/^https?:\/\//i, 'Website must start with http(s)://').optional(),
    logo: z.string().trim().max(500).regex(/^(https?:\/\/|\/)/, 'Invalid logo link').optional(),
    coverImage: z.string().trim().max(500).regex(/^(https?:\/\/|\/)/, 'Invalid cover link').optional(),
    address: z.string().trim().min(3).max(300),
    area: opt(80),
    city: z.string().trim().min(2).max(80),
    district: opt(80),
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
    is24x7: z.boolean().default(false),
    hasEmergency: z.boolean().default(false),
    bedCount: z.coerce.number().int().min(0).max(20000).optional(),
    openTime: opt(10),
    closeTime: opt(10),
    establishedYear: z.coerce.number().int().min(1800).max(2100).optional(),
  })
  .refine((v) => (v.latitude == null) === (v.longitude == null), { message: 'Give both latitude and longitude, or neither' });

function slugBase(name: string) {
  const s = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  return s || 'hospital';
}

// Super admin adds an ownerless, already-approved information listing.
export async function POST(req: Request) {
  const { error, user } = await requireRole(['SUPER_ADMIN']);
  if (error) return error;
  try {
    const b = createSchema.parse(await req.json());
    const dup = await prisma.hospital.findFirst({
      where: {
        deletedAt: null,
        name: { equals: b.name, mode: 'insensitive' },
        branches: { some: { city: { equals: b.city, mode: 'insensitive' } } },
      },
      select: { id: true },
    });
    if (dup) return NextResponse.json({ error: 'A hospital with this name already exists in ' + b.city }, { status: 409 });

    let created: { id: string; slug: string; branchId: string } | null = null;
    for (let i = 0; i < 5 && !created; i++) {
      const slug = slugBase(b.name) + '-' + Math.random().toString(36).slice(2, 6);
      try {
        created = await prisma.$transaction(async (tx) => {
          const h = await tx.hospital.create({
            data: {
              slug,
              name: b.name,
              nameBn: b.nameBn || null,
              type: b.type,
              about: b.about || null,
              website: b.website || null,
              logo: b.logo || null,
              coverImage: b.coverImage || null,
              phone: b.phone || null,
              email: b.email || null,
              establishedYear: b.establishedYear ?? null,
              status: 'APPROVED',
              verifiedAt: new Date(),
              isListing: true,
            },
          });
          const br = await tx.hospitalBranch.create({
            data: {
              hospitalId: h.id,
              name: b.name,
              code: 'MAIN',
              address: b.address,
              area: b.area || null,
              city: b.city,
              district: b.district || null,
              latitude: b.latitude ?? null,
              longitude: b.longitude ?? null,
              phone: b.phone || null,
              emergencyPhone: b.emergencyPhone || null,
              openTime: b.openTime || null,
              closeTime: b.closeTime || null,
              bedCount: b.bedCount ?? null,
              is24x7: b.is24x7,
              hasEmergency: b.hasEmergency,
              isMain: true,
            },
          });
          return { id: h.id, slug: h.slug, branchId: br.id };
        });
      } catch (e: any) {
        if (e?.code !== 'P2002') throw e;
      }
    }
    if (!created) return NextResponse.json({ error: 'Try again' }, { status: 500 });
    await logHospitalAudit({
      hospitalId: created.id,
      userId: user.id,
      branchId: created.branchId,
      action: 'HOSPITAL_LISTING_CREATED',
      resource: 'Hospital',
      resourceId: created.id,
      ipAddress: getClientIp(req),
      details: { name: b.name, city: b.city },
    });
    return NextResponse.json({ hospital: created }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.issues[0]?.message || 'Invalid input' }, { status: 400 });
    }
    console.error('[ADMIN_LISTING_CREATE]', e);
    return NextResponse.json({ error: 'Failed to create listing' }, { status: 500 });
  }
}
