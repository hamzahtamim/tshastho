import type { Prisma } from '@prisma/client';
import { memo } from '@/lib/memo';
import { prisma } from '@/lib/prisma';

// Data for the public Hospitals pages. Everything returned here is plain (no Decimal / Date),
// so it can be handed straight to client components.

export type HospitalCardData = {
  id: string;
  slug: string;
  name: string;
  nameBn: string | null;
  logo: string | null;
  cover: string | null;
  type: string;
  verified: boolean;
  doctors: number;
  beds: number | null;
  city: string;
  address: string;
  is24x7: boolean;
  emergency: boolean;
  departments: string[];
  services: string[];
  rating: number;
  reviews: number;
  views: number;
  badge: string | null;
  established: number | null;
};

export type HospitalSearchView = {
  q?: string;
  city?: string;
  area?: string;
  types?: string[];
  emergency?: boolean;
  is24x7?: boolean;
  services?: string[];
  depts?: string[];
  minRating?: number;
  sort?: string;
  page?: number;
};

const PAGE_SIZE = 12;

// One badge per card, from real data. A platform admin can pin one by hand with metadata.badge.
const CUSTOM_BADGES = ['Best Choice', 'International', 'Top Rated', 'Popular', 'Trusted'];
function pickBadge(x: { custom: unknown; rating: number; reviews: number; emergency: boolean; is24x7: boolean; views: number; verified: boolean }): string | null {
  if (typeof x.custom === 'string' && CUSTOM_BADGES.includes(x.custom)) return x.custom;
  if (x.rating >= 4.5 && x.reviews >= 3) return 'Top Rated';
  if (x.emergency && x.is24x7) return '24/7 Emergency';
  if (x.views >= 200) return 'Popular';
  if (x.verified) return 'Trusted';
  return null;
}

async function _searchHospitalsView(p: HospitalSearchView) {
  const page = Math.max(1, Math.floor(p.page ?? 1));

  const branchFilter: Prisma.HospitalBranchWhereInput = { isActive: true, deletedAt: null };
  if (p.city) branchFilter.city = { contains: p.city, mode: 'insensitive' };
  if (p.area) branchFilter.area = { contains: p.area, mode: 'insensitive' };
  if (p.emergency) branchFilter.hasEmergency = true;
  if (p.is24x7) branchFilter.is24x7 = true;
  if (p.depts && p.depts.length > 0) {
    branchFilter.departments = { some: { isActive: true, name: { in: p.depts, mode: 'insensitive' as const } } };
  }
  if (p.services && p.services.length > 0) {
    branchFilter.AND = p.services.map((n) => ({
      services: { some: { isActive: true, name: { equals: n, mode: 'insensitive' as const } } },
    }));
  }

  const where: Prisma.HospitalWhereInput = { status: 'APPROVED', deletedAt: null, branches: { some: branchFilter } };
  if (p.types && p.types.length > 0) where.type = { in: p.types };
  if (p.minRating && p.minRating > 0) where.averageRating = { gte: p.minRating };
  if (p.q) {
    where.OR = [
      { name: { contains: p.q, mode: 'insensitive' } },
      { nameBn: { contains: p.q, mode: 'insensitive' } },
      { branches: { some: { area: { contains: p.q, mode: 'insensitive' } } } },
      { branches: { some: { city: { contains: p.q, mode: 'insensitive' } } } },
      { branches: { some: { departments: { some: { name: { contains: p.q, mode: 'insensitive' } } } } } },
    ];
  }

  const orderBy: Prisma.HospitalOrderByWithRelationInput[] =
    p.sort === 'name'
      ? [{ name: 'asc' }]
      : p.sort === 'doctors'
        ? [{ doctors: { _count: 'desc' } }, { name: 'asc' }]
        : p.sort === 'rating'
          ? [{ averageRating: 'desc' }, { totalReviews: 'desc' }, { name: 'asc' }]
          : [{ viewCount: 'desc' }, { totalReviews: 'desc' }, { verifiedAt: 'desc' }, { name: 'asc' }];

  const [total, rows] = await Promise.all([
    prisma.hospital.count({ where }),
    prisma.hospital.findMany({
      where,
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        slug: true,
        name: true,
        nameBn: true,
        logo: true,
        coverImage: true,
        type: true,
        verifiedAt: true,
        averageRating: true,
        totalReviews: true,
        viewCount: true,
        establishedYear: true,
        metadata: true,
        _count: { select: { doctors: { where: { status: 'ACTIVE' } } } },
        branches: {
          where: { isActive: true, deletedAt: null },
          orderBy: { isMain: 'desc' },
          take: 4,
          select: {
            city: true,
            area: true,
            address: true,
            is24x7: true,
            hasEmergency: true,
            bedCount: true,
            departments: { where: { isActive: true }, take: 8, select: { name: true } },
            services: { where: { isActive: true }, orderBy: { category: 'asc' }, take: 10, select: { name: true } },
          },
        },
      },
    }),
  ]);

  const items: HospitalCardData[] = rows.map((h) => {
    const main = h.branches[0];
    const beds = h.branches.reduce((s, b) => s + (b.bedCount || 0), 0);
    const emergency = h.branches.some((b) => b.hasEmergency);
    const is24x7 = h.branches.some((b) => b.is24x7);
    const rating = Math.round((h.averageRating || 0) * 10) / 10;
    return {
      id: h.id,
      slug: h.slug,
      name: h.name,
      nameBn: h.nameBn,
      logo: h.logo,
      cover: h.coverImage,
      type: h.type,
      verified: !!h.verifiedAt,
      doctors: h._count.doctors,
      beds: beds > 0 ? beds : null,
      city: main ? [main.area, main.city].filter(Boolean).join(', ') : '',
      address: main?.address || '',
      is24x7,
      emergency,
      departments: Array.from(new Set(h.branches.flatMap((b) => b.departments.map((d) => d.name)))).slice(0, 8),
      services: Array.from(new Set(h.branches.flatMap((b) => b.services.map((s) => s.name)))).slice(0, 10),
      rating,
      reviews: h.totalReviews || 0,
      views: h.viewCount || 0,
      established: h.establishedYear || null,
      badge: pickBadge({ custom: (h.metadata as { badge?: unknown } | null)?.badge, rating, reviews: h.totalReviews || 0, emergency, is24x7, views: h.viewCount || 0, verified: !!h.verifiedAt }),
    };
  });

  return { items, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), pageSize: PAGE_SIZE };
}

/** Cities and hospital types that actually exist, for the filter lists. */
async function _getHospitalFilterOptions() {
  const [cities, types, depts, areas] = await Promise.all([
    prisma.hospitalBranch.findMany({
      where: { isActive: true, deletedAt: null, city: { not: null }, hospital: { status: 'APPROVED', deletedAt: null } },
      distinct: ['city'],
      select: { city: true },
      orderBy: { city: 'asc' },
      take: 60,
    }),
    prisma.hospital.findMany({ where: { status: 'APPROVED', deletedAt: null }, distinct: ['type'], select: { type: true }, take: 20 }),
    prisma.hospitalDepartment.groupBy({
      by: ['name'],
      where: { isActive: true, branch: { isActive: true, deletedAt: null, hospital: { status: 'APPROVED', deletedAt: null } } },
      _count: { name: true },
      orderBy: { _count: { name: 'desc' } },
      take: 24,
    }),
    prisma.hospitalBranch.findMany({
      where: { isActive: true, deletedAt: null, area: { not: null }, hospital: { status: 'APPROVED', deletedAt: null } },
      distinct: ['area'],
      select: { area: true },
      orderBy: { area: 'asc' },
      take: 80,
    }),
  ]);
  return {
    cities: cities.map((c) => c.city as string).filter(Boolean),
    types: types.map((t) => t.type),
    depts: depts.map((d) => d.name),
    areas: areas.map((a) => a.area as string).filter(Boolean),
  };
}

export type HospitalExtras = {
  gallery: string[];
  tourVideoUrl: string | null;
  faqs: { q: string; a: string }[];
  rating: number;
  reviews: number;
  views: number;
  established: number | null;
  dist: number[]; // review counts for 5..1 stars
  latest: { id: string; rating: number; comment: string | null; createdAt: string; name: string; avatar: string | null }[];
};

/** Gallery, tour video, FAQs, rating, views and the latest reviews for one hospital. */
export async function getHospitalExtras(id: string): Promise<HospitalExtras> {
  const h = await prisma.hospital.findUnique({
    where: { id },
    select: { metadata: true, averageRating: true, totalReviews: true, viewCount: true, establishedYear: true },
  });
  const m = (h?.metadata && typeof h.metadata === 'object' && !Array.isArray(h.metadata) ? h.metadata : {}) as { gallery?: unknown; tourVideoUrl?: unknown; faqs?: unknown };
  const gallery = Array.isArray(m.gallery) ? m.gallery.filter((u): u is string => typeof u === 'string' && /^(https:\/\/|\/)/.test(u)).slice(0, 12) : [];
  const tourVideoUrl = typeof m.tourVideoUrl === 'string' && /^https?:\/\//.test(m.tourVideoUrl) ? m.tourVideoUrl : null;
  const faqs = Array.isArray(m.faqs)
    ? m.faqs.filter((f): f is { q: string; a: string } => !!f && typeof (f as { q?: unknown }).q === 'string' && typeof (f as { a?: unknown }).a === 'string').slice(0, 10)
    : [];
  const [rows, grouped] = await Promise.all([
    prisma.hospitalReview.findMany({ where: { hospitalId: id, isPublic: true }, orderBy: { createdAt: 'desc' }, take: 10 }),
    prisma.hospitalReview.groupBy({ by: ['rating'], where: { hospitalId: id, isPublic: true }, _count: { rating: true } }),
  ]);
  const users = await prisma.user.findMany({ where: { id: { in: rows.map((r) => r.patientId) } }, select: { id: true, name: true, avatarUrl: true } });
  const byId = new Map(users.map((u) => [u.id, u]));
  const dist = [5, 4, 3, 2, 1].map((n) => grouped.find((g) => g.rating === n)?._count.rating || 0);
  return {
    gallery,
    tourVideoUrl,
    faqs,
    rating: Math.round((h?.averageRating || 0) * 10) / 10,
    reviews: h?.totalReviews || 0,
    views: h?.viewCount || 0,
    established: h?.establishedYear || null,
    dist,
    latest: rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt.toISOString(),
      name: byId.get(r.patientId)?.name || 'Patient',
      avatar: byId.get(r.patientId)?.avatarUrl || null,
    })),
  };
}


export function getHospitalFilterOptions() {
  return memo("hospital-filter-options", 300_000, () => _getHospitalFilterOptions());
}

export function searchHospitalsView(p: Parameters<typeof _searchHospitalsView>[0]) {
  return memo("hosp:" + JSON.stringify(p), 30_000, () => _searchHospitalsView(p));
}
