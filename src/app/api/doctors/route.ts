import { NextResponse } from 'next/server';
import { PUBLIC_CACHE } from "@/lib/cache";
import { prisma } from '@/lib/prisma';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams.get('q') || '';
  const specialty = url.searchParams.get('specialty') || '';
  const city = url.searchParams.get('city') || '';
  const online = url.searchParams.get('online') === 'true';
  const minFee = url.searchParams.get('minFee');
  const maxFee = url.searchParams.get('maxFee');
  const sort = url.searchParams.get('sort') || 'rating';
  const limit = Math.min(Number(url.searchParams.get('limit') || 50), 100);
  const lite = url.searchParams.get('lite') === '1';
  const page = Math.max(1, Number(url.searchParams.get('page')) || 1);

  const mode = url.searchParams.get('mode') || 'all';
  const registeredCond = { user: { isActive: true, role: 'DOCTOR' } };
  const directoryCond = { claimStatus: { in: ['UNCLAIMED', 'PENDING'] as any } };
  const where: any = {
    AND: [
      mode === 'booking' ? registeredCond : mode === 'directory' ? directoryCond : { OR: [registeredCond, directoryCond] },
    ],
  };

  if (q) {
    where.AND.push({ OR: [
      { user: { name: { contains: q, mode: 'insensitive' } } },
      { specialty: { contains: q, mode: 'insensitive' } },
      { specialties: { some: { name: { contains: q, mode: 'insensitive' } } } },
      { fullName: { contains: q, mode: 'insensitive' } },
      { licenseNumber: { contains: q, mode: 'insensitive' } },
    ] });
  }
  if (specialty) where.AND.push({ OR: [
    { specialty: { contains: specialty, mode: 'insensitive' } },
    { specialties: { some: { name: { contains: specialty, mode: 'insensitive' } } } },
  ] });
  const hospital = (url.searchParams.get('hospital') || '').trim();
  if (hospital) where.AND.push({ OR: [
    { hospitalAffiliation: { contains: hospital, mode: 'insensitive' } },
    { chambers: { some: { isActive: true, name: { contains: hospital, mode: 'insensitive' } } } },
  ] });
  const gender = (url.searchParams.get('gender') || '').toUpperCase();
  if (['MALE', 'FEMALE', 'OTHER'].includes(gender)) where.gender = gender;
  const minExp = Number(url.searchParams.get('minExp'));
  if (minExp > 0) where.experience = { gte: minExp };
  const minRating = Number(url.searchParams.get('minRating'));
  if (minRating > 0) where.averageRating = { gte: minRating };
  if (city) where.chamberAddress = { contains: city, mode: 'insensitive' };
  if (online) where.onlineAvailable = true;
  if (minFee || maxFee) {
    where.consultationFee = {};
    if (minFee) where.consultationFee.gte = Number(minFee);
    if (maxFee) where.consultationFee.lte = Number(maxFee);
  }

  const orderBy: any =
    sort === 'fee_low' ? { consultationFee: 'asc' } :
    sort === 'fee_high' ? { consultationFee: 'desc' } :
    sort === 'experience' ? { experience: 'desc' } :
    { averageRating: 'desc' };

  const total = await prisma.doctor.count({ where });
  const doctors = await prisma.doctor.findMany({
    where,
    orderBy: [orderBy, { id: 'asc' }],
    skip: (page - 1) * limit,
    take: limit,
    include: {
      user: { select: { id: true, name: true, avatarUrl: true } },
      specialties: true,
      ...(lite ? {} : {
        qualifications: { orderBy: { year: 'desc' }, take: 3 },
        chambers: { where: { isActive: true }, orderBy: { isPrimary: 'desc' } },
      }),
    },
  });

  const out = doctors.map((d: any) => {
    const isClaimed = d.claimStatus === 'CLAIMED' && !!d.userId;
    const base: any = { ...d, isClaimed, displayName: d.user?.name || d.fullName || 'Doctor' };
    if (!isClaimed) { delete base.bookingPhone; delete base.userId; }
    return base;
  });
  return NextResponse.json({ success: true, doctors: out, count: out.length, total, page, pages: Math.ceil(total / limit) }, { headers: url.search ? { 'Cache-Control': 'no-store' } : PUBLIC_CACHE });
}
