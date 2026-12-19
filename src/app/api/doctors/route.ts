import { NextResponse } from 'next/server';
import { PUBLIC_CACHE } from "@/lib/cache";
import { prisma } from '@/lib/prisma';
import { withConsistentFees, canonicalSpecialty, specialtyVariants, canonicalDistrict, districtVariants } from '@/lib/doctor-seo';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams.get('q') || '';
  const specialty = url.searchParams.get('specialty') || '';
  const city = url.searchParams.get('city') || '';
  const online = url.searchParams.get('online') === 'true';
  const minFee = url.searchParams.get('minFee');
  const maxFee = url.searchParams.get('maxFee');
  const sort = url.searchParams.get('sort') || 'rating';
  const limit = Math.max(1, Math.min(Number(url.searchParams.get('limit')) || 50, 100));
  const lite = url.searchParams.get('lite') === '1';
  const page = Math.max(1, Number(url.searchParams.get('page')) || 1);

  const mode = url.searchParams.get('mode') || 'all';
  // Bookable = claimed + KYC approved (VERIFIED) + active doctor account.
  // mode=booking must never return a PENDING/REJECTED doctor.
  const registeredCond = { user: { isActive: true, role: 'DOCTOR' } };
  const bookableCond = { claimStatus: 'CLAIMED', verificationStatus: 'VERIFIED', user: { isActive: true, role: 'DOCTOR' } };
  const directoryCond = { claimStatus: { in: ['UNCLAIMED', 'PENDING'] as any } };
  const where: any = {
    AND: [
      mode === 'booking' ? bookableCond : mode === 'directory' ? directoryCond : { OR: [registeredCond, directoryCond] },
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
  if (specialty) {
    // Canonical mapping: ?specialty=Medicine Specialist / internal-medicine
    // / medicine all match the same doctors (exact alias spellings).
    const canon = canonicalSpecialty(specialty.replace(/-/g, ' '));
    const variants = specialtyVariants(canon.slug);
    where.AND.push(variants.length ? { OR: variants.flatMap((v: string) => [
      { specialty: { equals: v, mode: 'insensitive' } },
      { specialties: { some: { name: { equals: v, mode: 'insensitive' } } } },
    ]) } : { OR: [
      { specialty: { contains: specialty, mode: 'insensitive' } },
      { specialties: { some: { name: { contains: specialty, mode: 'insensitive' } } } },
    ] });
  }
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
  if (city) {
    const canonCity = canonicalDistrict(city.replace(/-/g, ' '));
    where.AND.push({ OR: [
      ...districtVariants(canonCity.slug).map((v: string) => ({ district: { equals: v, mode: 'insensitive' } })),
      { chamberAddress: { contains: city, mode: 'insensitive' } },
      { chambers: { some: { isActive: true, OR: [
        { city: { contains: city, mode: 'insensitive' } },
        { area: { contains: city, mode: 'insensitive' } },
      ] } } },
    ] });
  }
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
      chambers: { where: { isActive: true }, orderBy: { isPrimary: 'desc' } },
      ...(lite ? {} : {
        qualifications: { orderBy: { year: 'desc' }, take: 3 },
      }),
    },
  });

  const out = doctors.map((d: any) => {
    const base: any = withConsistentFees({ ...d, displayName: d.user?.name || d.fullName || 'Doctor' });
    // Non-bookable (directory or KYC pending/rejected): no booking phone,
    // no license number, no user id. isClaimed in the payload = bookable
    // (see withConsistentFees); isClaimedReal keeps the true claim state.
    if (!base.isBookable) { delete base.bookingPhone; delete base.userId; delete base.licenseNumber; }
    return base;
  });
  return NextResponse.json({ success: true, doctors: out, count: out.length, total, page, pages: Math.ceil(total / limit) }, { headers: url.search ? { 'Cache-Control': 'no-store' } : PUBLIC_CACHE });
}
