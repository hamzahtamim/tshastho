import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { HOSPITAL_TYPES } from '@/lib/hospital-constants';
import { getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';

const httpLink = z
  .string()
  .trim()
  .max(500)
  .refine((v) => {
    if (v === '') return true;
    try {
      const u = new URL(v);
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'Must be a valid http(s) link');

// strict: name and licenseNo cannot be changed here
const bodySchema = z.strictObject({
  nameBn: z.string().trim().max(150).optional(),
  type: z.enum(HOSPITAL_TYPES).optional(),
  about: z.string().trim().max(3000).optional(),
  logo: httpLink.optional(),
  website: httpLink.optional(),
  phone: z.string().trim().max(20).optional(),
  coverImage: httpLink.optional(),
  establishedYear: z.union([z.number().int().min(1800).max(new Date().getFullYear()), z.null()]).optional(),
  tourVideoUrl: httpLink.optional(),
  gallery: z.array(httpLink.refine((v) => v !== '', 'Gallery link is empty')).max(12).optional(),
  faqs: z.array(z.strictObject({ q: z.string().trim().min(1).max(200), a: z.string().trim().min(1).max(800) })).max(10).optional(),
  emergencyPhone: z.string().trim().max(20).optional(),
  facebook: httpLink.optional(),
  addressNote: z.string().trim().max(300).optional(),
  openingHours: z.string().trim().max(120).optional(),
  accreditation: z.string().trim().max(200).optional(),
});

const nul = (v: string | undefined) => (v === undefined ? undefined : v === '' ? null : v);

const SELECT = {
  id: true,
  slug: true,
  name: true,
  nameBn: true,
  type: true,
  about: true,
  logo: true,
  website: true,
  phone: true,
  coverImage: true,
  establishedYear: true,
  metadata: true,
  licenseNo: true,
  status: true,
} as const;

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: ['OWNER', 'ADMIN'], requireApproved: false });
  if (access.error) return access.error;

  const hospital = await prisma.hospital.findFirst({ where: { id, deletedAt: null }, select: SELECT });
  if (!hospital) return NextResponse.json({ error: 'Hospital not found' }, { status: 404 });
  return NextResponse.json({ hospital });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: ['OWNER', 'ADMIN'], requireApproved: false });
  if (access.error) return access.error;
  const { user, hospital: ctx, isPlatformAdmin } = access;

  if (ctx.status === 'SUSPENDED' && !isPlatformAdmin) {
    return NextResponse.json({ error: 'This hospital is suspended. Please contact support.' }, { status: 403 });
  }

  let b: z.infer<typeof bodySchema>;
  try {
    b = bodySchema.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : 'Invalid JSON';
    return NextResponse.json({ error: `Invalid request: ${msg}` }, { status: 400 });
  }

  const data: Prisma.HospitalUpdateInput = {};
  if (b.nameBn !== undefined) data.nameBn = nul(b.nameBn);
  if (b.type !== undefined) data.type = b.type;
  if (b.about !== undefined) data.about = nul(b.about);
  if (b.logo !== undefined) data.logo = nul(b.logo);
  if (b.website !== undefined) data.website = nul(b.website);
  if (b.phone !== undefined) data.phone = nul(b.phone);

  if (b.coverImage !== undefined) data.coverImage = nul(b.coverImage);
  if (b.establishedYear !== undefined) data.establishedYear = b.establishedYear;

  // gallery, tour video and FAQs live in the hospital's metadata (other keys are kept)
  if (b.gallery !== undefined || b.tourVideoUrl !== undefined || b.faqs !== undefined || b.emergencyPhone !== undefined || b.facebook !== undefined || b.addressNote !== undefined || b.openingHours !== undefined || b.accreditation !== undefined) {
    const cur = await prisma.hospital.findUnique({ where: { id }, select: { metadata: true } });
    const meta: Record<string, unknown> = cur?.metadata && typeof cur.metadata === 'object' && !Array.isArray(cur.metadata) ? { ...(cur.metadata as Record<string, unknown>) } : {};
    if (b.gallery !== undefined) meta.gallery = b.gallery;
    if (b.tourVideoUrl !== undefined) meta.tourVideoUrl = b.tourVideoUrl;
    if (b.faqs !== undefined) meta.faqs = b.faqs;
    if (b.emergencyPhone !== undefined) meta.emergencyPhone = b.emergencyPhone;
    if (b.facebook !== undefined) meta.facebook = b.facebook;
    if (b.addressNote !== undefined) meta.addressNote = b.addressNote;
    if (b.openingHours !== undefined) meta.openingHours = b.openingHours;
    if (b.accreditation !== undefined) meta.accreditation = b.accreditation;
    data.metadata = meta as Prisma.InputJsonValue;
  }

  const fields = Object.keys(data);
  if (fields.length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  }

  const hospital = await prisma.hospital.update({ where: { id }, data, select: SELECT });

  await logHospitalAudit({
    hospitalId: id,
    userId: user.id,
    action: 'HOSPITAL_PROFILE_UPDATED',
    resource: 'Hospital',
    resourceId: id,
    ipAddress: getClientIp(req),
    details: { fields },
  });

  return NextResponse.json({ success: true, hospital });
}
