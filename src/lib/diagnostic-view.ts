import { prisma } from '@/lib/prisma';
import { unstable_cache } from 'next/cache';

/* Public Diagnostic pages: list search + details data. Only centers whose account is APPROVED are public. */

export type DiagCard = {
  id: string; name: string; logo: string | null; cover: string | null; tagline: string | null; blurb: string;
  address: string; city: string; area: string | null; phone: string | null;
  isOpen: boolean; openTime: string | null; closeTime: string | null; open24: boolean; homeCollection: boolean;
  rating: number; reviews: number; views: number; tests: number; fromPrice: number | null; fastest: number | null;
  cats: string[]; branches: number; badge: string | null;
  lat: number | null; lng: number | null; distanceKm: number | null; international: boolean; certs: string[];
};
export type DiagQuery = { q: string; city: string; cats: string[]; minRating: number; maxPrice: number; minPrice: number; home: boolean; open: boolean; flag: '' | 'top' | 'home' | '24x7' | 'open' | 'intl'; sort: string; page: number; near: { lat: number; lng: number } | null };
export const DIAG_PAGE_SIZE = 6;

const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const asObj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const asStr = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

export type DiagMeta = { about: string; gallery: { url: string; caption: string }[]; faqs: { q: string; a: string }[]; highlights: string[]; tourVideoUrl: string; badge: string; international: boolean; certs: string[]; teamPhotos: Record<string, string> };
export function readMeta(raw: unknown): DiagMeta {
  const m = asObj(raw);
  const gallery = (Array.isArray(m.gallery) ? m.gallery : []).map((g) => (typeof g === 'string' ? { url: g, caption: '' } : { url: asStr(asObj(g).url), caption: cleanDiagText(asStr(asObj(g).caption)) })).filter((g) => g.url).slice(0, 24);
  const faqs = (Array.isArray(m.faqs) ? m.faqs : []).map((f) => ({ q: cleanDiagText(asStr(asObj(f).q)), a: cleanDiagText(asStr(asObj(f).a)) })).filter((f) => f.q && f.a).slice(0, 20);
  const highlights = (Array.isArray(m.highlights) ? m.highlights : []).map((x) => cleanDiagText(asStr(x))).filter(Boolean).slice(0, 6);
  const tp = asObj(m.teamPhotos); const teamPhotos: Record<string, string> = {};
  Object.keys(tp).slice(0, 40).forEach((k) => { const u = asStr(tp[k]); if (u) teamPhotos[k] = u; });
  const certs = (Array.isArray(m.certifications) ? m.certifications : []).map((x) => cleanDiagText(asStr(x))).filter(Boolean).slice(0, 6);
  return { about: cleanDiagText(asStr(m.about)), gallery, faqs, highlights, tourVideoUrl: asStr(m.tourVideoUrl), badge: asStr(m.badge), international: m.international === true, certs, teamPhotos };
}


/* ---- Public display cleanup (display only; stored data is never changed) ----
   Centre data entered by hand can carry misspellings / spacing slips that then
   show on the public pages, e.g. "Haij diagonstic", "Accurate - realeble -timely"
   or an address of "Dhaka,Dhaka". Correct the known slips, normalise comma /
   hyphen spacing and drop duplicated address segments so the public card and
   detail page always read cleanly even before the owner fixes the source data. */
const SPELL: Record<string, string> = {
  diagonstic: 'diagnostic', diagnotic: 'diagnostic', diagnostc: 'diagnostic', diagnositc: 'diagnostic',
  realeble: 'reliable', reliabel: 'reliable', realible: 'reliable',
  accurat: 'accurate', acurate: 'accurate', timly: 'timely', timelyy: 'timely',
  labratory: 'laboratory', pathalogy: 'pathology', hosptial: 'hospital', clinc: 'clinic',
  medicle: 'medical', servise: 'service', qualty: 'quality', reportng: 'reporting',
};
const keepCase = (from: string, to: string) =>
  from === from.toUpperCase() && from.length > 2 ? to.toUpperCase()
  : /^[A-Z]/.test(from) ? to.charAt(0).toUpperCase() + to.slice(1) : to;
export const cleanDiagText = (v?: string | null): string =>
  String(v ?? '')
    .replace(/\s+/g, ' ')
    .replace(/\s*,(?=\s*[A-Za-z])\s*/g, ', ') // "Dhaka,Dhaka" -> "Dhaka, Dhaka" (1,000 untouched)
    .replace(/,(\s*,)+/g, ',')
    .replace(/\s+-\s*/g, ' - ')         // "Accurate -timely" -> "Accurate - timely"
    .replace(/\s*-\s+/g, ' - ')
    .replace(/[A-Za-z]+/g, (w) => { const fix = SPELL[w.toLowerCase()]; return fix ? keepCase(w, fix) : w; })
    .replace(/^[\s,.-]+|[\s,]+$/g, '')
    .trim();
/* Names / cities: also lift all-lowercase words ("haij diagnostic" -> "Haij
   Diagnostic", "dhaka" -> "Dhaka") without touching acronyms like MRI / CT. */
export const cleanDiagName = (v?: string | null): string =>
  cleanDiagText(v).replace(/(^|[\s\-/(&])([a-z][a-z']{1,})/g, (_m, pre, w) => pre + w.charAt(0).toUpperCase() + w.slice(1));
/* Taglines: clean, then capitalise each " - " segment; empty stays empty so the
   page's own clean fallback line is used instead of a broken tagline. */
export const cleanDiagTagline = (v?: string | null): string | null => {
  const t = cleanDiagText(v);
  if (!t) return null;
  return t.split(' - ').map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join(' - ');
};
/* Address: comma-spacing fixed and duplicated segments dropped, so
   address/area/city of Dhaka/Dhaka/Dhaka display once as "Dhaka". */
export const cleanDiagAddress = (...parts: (string | null | undefined)[]): string => {
  const seen = new Set<string>(); const out: string[] = [];
  for (const part of parts) for (const seg of cleanDiagText(part).split(', ')) {
    const k = seg.trim().toLowerCase(); if (!k || seen.has(k)) continue;
    seen.add(k); out.push(cleanDiagName(seg.trim()));
  }
  return out.join(', ');
};

const is24 = (o: string | null, c: string | null) => {
  if (!o || !c) return false;
  const n = (s: string) => s.replace(/\s/g, '').toLowerCase();
  return (n(o) === n(c)) || (/^(00:00|12:00am|0:00)$/.test(n(o)) && /^(23:59|24:00|11:59pm|12:00am)$/.test(n(c)));
};
export const pickBadge = (rating: number, reviews: number, views: number, manual: string) => {
  if (manual) return manual;
  if (reviews >= 3 && rating >= 4.5) return 'Top Rated';
  if (reviews >= 3 && rating >= 4) return 'Trusted';
  if (views >= 500) return 'Popular';
  return null;
};

const APPROVED = { user: { status: 'APPROVED' as const } };

async function cardRows(where: object) {
  const centers = await prisma.diagnostic.findMany({
    where: { ...APPROVED, ...where },
    select: {
      id: true, centerName: true, logo: true, tagline: true, address: true, area: true, city: true, phone: true, helpline: true,
      isOpen: true, openTime: true, closeTime: true, homeCollection: true, coverImage: true, averageRating: true, totalReviews: true,
      viewCount: true, metadata: true, mapLat: true, mapLng: true, _count: { select: { branches: true } },
    },
  });
  const ids = centers.map((c) => c.id);
  if (ids.length === 0) return [] as DiagCard[];
  const [agg, byCat] = await Promise.all([
    prisma.diagnosticTest.groupBy({ by: ['diagnosticId'], where: { isActive: true, diagnosticId: { in: ids } }, _count: { _all: true }, _min: { price: true, reportingHours: true } }),
    prisma.diagnosticTest.groupBy({ by: ['diagnosticId', 'departmentId'], where: { isActive: true, departmentId: { not: null }, diagnosticId: { in: ids } }, _count: { _all: true } }),
  ]);
  const depIds = [...new Set(byCat.map((r) => r.departmentId).filter((x): x is string => !!x))];
  const deps = depIds.length ? await prisma.diagnosticDepartment.findMany({ where: { id: { in: depIds } }, select: { id: true, name: true } }) : [];
  const depName = new Map(deps.map((d) => [d.id, d.name]));
  const aggBy = new Map(agg.map((a) => [a.diagnosticId, a]));
  return centers.map((c): DiagCard => {
    const a = aggBy.get(c.id);
    const m = readMeta(c.metadata);
    const cats = byCat.filter((r) => r.diagnosticId === c.id && r.departmentId).sort((x, y) => y._count._all - x._count._all).map((r) => depName.get(r.departmentId as string)).filter((n): n is string => !!n);
    const tests = a?._count._all || 0;
    const rating = num(c.averageRating);
    const name = cleanDiagName(c.centerName) || 'Diagnostic Center';
    const city = cleanDiagName(c.city);
    const tagline = cleanDiagTagline(c.tagline);
    return {
      id: c.id, name, logo: c.logo, cover: c.coverImage, tagline,
      blurb: m.about || tagline || (tests ? `${name} offers ${tests} diagnostic tests${cats.length ? ` across ${cats.length} categories` : ''}${city ? ` in ${city}` : ''}.` : `Diagnostic center${city ? ` in ${city}` : ''}.`),
      address: cleanDiagAddress(c.address, c.area, c.city), city, area: c.area ? cleanDiagName(c.area) : c.area, phone: c.helpline || c.phone,
      isOpen: c.isOpen, openTime: c.openTime, closeTime: c.closeTime, open24: is24(c.openTime, c.closeTime), homeCollection: c.homeCollection,
      rating, reviews: c.totalReviews, views: c.viewCount, tests, fromPrice: a?._min.price != null ? num(a._min.price) : null, fastest: a?._min.reportingHours ?? null,
      cats: cats.map((x) => cleanDiagName(x)), branches: c._count.branches, badge: pickBadge(rating, c.totalReviews, c.viewCount, m.badge),
      lat: c.mapLat ?? null, lng: c.mapLng ?? null, distanceKm: null, international: m.international, certs: m.certs,
    };
  });
}

const km = (a: number, b: number, c: number, d: number) => {
  const r = Math.PI / 180, dLat = (c - a) * r, dLng = (d - b) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

export async function searchDiagnosticsView(f: DiagQuery) {
  let rows = [...(await cachedAllRows())];
  const q = f.q.trim().toLowerCase();
  if (q) {
    const hit = await prisma.diagnosticTest.findMany({ where: { isActive: true, name: { contains: f.q.trim(), mode: 'insensitive' }, diagnosticId: { in: rows.map((r) => r.id) } }, select: { diagnosticId: true }, distinct: ['diagnosticId'] });
    const byTest = new Set(hit.map((h) => h.diagnosticId));
    rows = rows.filter((r) => byTest.has(r.id) || [r.name, r.address, r.tagline].filter(Boolean).join(' ').toLowerCase().includes(q));
  }
  if (f.city) rows = rows.filter((r) => r.city.toLowerCase() === f.city.toLowerCase());
  if (f.cats.length) rows = rows.filter((r) => f.cats.some((c) => r.cats.some((x) => x.toLowerCase() === c.toLowerCase())));
  if (f.minRating > 0) rows = rows.filter((r) => r.rating >= f.minRating);
  if (f.minPrice > 0) rows = rows.filter((r) => r.fromPrice != null && r.fromPrice >= f.minPrice);
  if (f.home) rows = rows.filter((r) => r.homeCollection);
  if (f.open) rows = rows.filter((r) => r.isOpen);
  if (f.maxPrice > 0) rows = rows.filter((r) => r.fromPrice != null && r.fromPrice <= f.maxPrice);
  if (f.flag === 'top') rows = rows.filter((r) => r.rating >= 4.5 && r.reviews >= 3);
  if (f.flag === 'home') rows = rows.filter((r) => r.homeCollection);
  if (f.flag === '24x7') rows = rows.filter((r) => r.open24);
  if (f.flag === 'open') rows = rows.filter((r) => r.isOpen);
  if (f.flag === 'intl') rows = rows.filter((r) => r.international);
  if (f.near) {
    const n = f.near;
    rows = rows.map((r) => ({ ...r, distanceKm: r.lat != null && r.lng != null ? Math.round(km(n.lat, n.lng, r.lat, r.lng) * 10) / 10 : null }));
  }
  const by: Record<string, (a: DiagCard, b: DiagCard) => number> = {
    popular: (a, b) => b.views - a.views || b.reviews - a.reviews,
    rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
    tests: (a, b) => b.tests - a.tests,
    price: (a, b) => (a.fromPrice ?? 1e12) - (b.fromPrice ?? 1e12),
    name: (a, b) => a.name.localeCompare(b.name),
    nearest: (a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9) || b.views - a.views,
  };
  rows.sort(by[f.sort] || by.popular);
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / DIAG_PAGE_SIZE));
  const page = Math.min(Math.max(1, f.page), pages);
  return { items: rows.slice((page - 1) * DIAG_PAGE_SIZE, page * DIAG_PAGE_SIZE), total, page, pages };
}

async function getFilterOptionsRaw() {
  const centers = await prisma.diagnostic.findMany({ where: APPROVED, select: { id: true, city: true } });
  const ids = centers.map((c) => c.id);
  const cities = [...new Map(centers.map((c) => cleanDiagName(c.city)).filter(Boolean).map((x) => [x.toLowerCase(), x] as const)).values()].sort();
  if (ids.length === 0) return { cities, cats: [] as string[], priceMax: 0, centers: 0, tests: 0, homeCenters: 0 };
  const [deps, mx, tests, home] = await Promise.all([
    prisma.diagnosticTest.groupBy({ by: ['departmentId'], where: { isActive: true, departmentId: { not: null }, diagnosticId: { in: ids } }, _count: { _all: true } }),
    prisma.diagnosticTest.aggregate({ where: { isActive: true, diagnosticId: { in: ids } }, _max: { price: true } }),
    prisma.diagnosticTest.count({ where: { isActive: true, diagnosticId: { in: ids } } }),
    prisma.diagnostic.count({ where: { ...APPROVED, homeCollection: true } }),
  ]);
  const names = await prisma.diagnosticDepartment.findMany({ where: { id: { in: deps.map((d) => d.departmentId as string) } }, select: { id: true, name: true } });
  const nm = new Map(names.map((n) => [n.id, n.name]));
  const tally = new Map<string, number>();
  deps.forEach((d) => { const n = cleanDiagName(nm.get(d.departmentId as string)); if (n) tally.set(n, (tally.get(n) || 0) + d._count._all); });
  const cats = [...tally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([n]) => n);
  const top = num(mx._max.price);
  return { cities, cats, priceMax: top > 0 ? Math.ceil(top / 500) * 500 : 0, centers: ids.length, tests, homeCenters: home };
}

/* ---------------- details ---------------- */
export type DiagDetail = {
  id: string; name: string; logo: string | null; cover: string | null; tagline: string | null; about: string; verified: boolean;
  address: string; city: string; area: string | null; phone: string | null; helpline: string | null; email: string | null; website: string | null;
  isOpen: boolean; openTime: string | null; closeTime: string | null; open24: boolean; homeCollection: boolean; established: number | null;
  rating: number; reviews: number; views: number; patients: number; badge: string | null;
  highlights: string[]; gallery: { url: string; caption: string }[]; faqs: { q: string; a: string }[]; tourVideoUrl: string;
  lat: number | null; lng: number | null; international: boolean; certs: string[];
  branches: { id: string; name: string; address: string | null; city: string | null; phone: string | null; isMain: boolean }[];
  cats: { name: string; count: number }[];
  tests: { id: string; code: string; name: string; cat: string; sample: string | null; fasting: boolean; hours: number; price: number; home: boolean }[];
  testTotal: number;
  packages: { id: string; name: string; description: string | null; price: number; worth: number; items: string[] }[];
  team: { id: string; name: string; degree: string | null; designation: string | null; photo: string | null }[];
  dist: number[]; latest: { id: string; rating: number; comment: string | null; createdAt: string; name: string; avatar: string | null }[];
  similar: DiagCard[];
};

async function getDetailRaw(id: string): Promise<DiagDetail | null> {
  const c = await prisma.diagnostic.findFirst({
    where: { id, ...APPROVED },
    select: {
      id: true, centerName: true, logo: true, tagline: true, address: true, area: true, city: true, phone: true, helpline: true, email: true, website: true,
      isOpen: true, openTime: true, closeTime: true, homeCollection: true, coverImage: true, establishedYear: true, averageRating: true, totalReviews: true, viewCount: true, metadata: true, mapLat: true, mapLng: true,
      branches: { where: { isActive: true }, select: { id: true, name: true, address: true, city: true, phone: true, isMain: true }, orderBy: [{ isMain: 'desc' }, { name: 'asc' }] },
    },
  });
  if (!c) return null;
  const [tests, testTotal, pkgs, signers, patients, grp, latest] = await Promise.all([
    prisma.diagnosticTest.findMany({ where: { diagnosticId: id, isActive: true }, select: { id: true, code: true, name: true, sampleType: true, price: true, reportingHours: true, fastingRequired: true, homeCollection: true, department: { select: { name: true } } }, orderBy: { name: 'asc' }, take: 800 }),
    prisma.diagnosticTest.count({ where: { diagnosticId: id, isActive: true } }),
    prisma.diagnosticPackage.findMany({ where: { diagnosticId: id, isActive: true }, select: { id: true, name: true, description: true, price: true, items: { select: { test: { select: { name: true, price: true } } } } }, orderBy: { price: 'asc' }, take: 24 }),
    prisma.diagnosticSigner.findMany({ where: { diagnosticId: id, isActive: true }, select: { id: true, name: true, degree: true, designation: true }, orderBy: [{ isDefault: 'desc' }, { name: 'asc' }], take: 12 }),
    prisma.diagnosticPatient.count({ where: { diagnosticId: id } }),
    prisma.diagnosticReview.groupBy({ by: ['rating'], where: { diagnosticId: id, isPublic: true }, _count: { _all: true } }),
    prisma.diagnosticReview.findMany({ where: { diagnosticId: id, isPublic: true }, orderBy: { createdAt: 'desc' }, take: 10 }),
  ]);
  const users = latest.length ? await prisma.user.findMany({ where: { id: { in: latest.map((r) => r.patientId) } }, select: { id: true, name: true, avatarUrl: true } }) : [];
  const uBy = new Map(users.map((u) => [u.id, u]));
  const dist = [0, 0, 0, 0, 0]; grp.forEach((g) => { if (g.rating >= 1 && g.rating <= 5) dist[g.rating - 1] = g._count._all; });
  const m = readMeta(c.metadata);
  const catMap = new Map<string, number>();
  tests.forEach((t) => { const n = cleanDiagName(t.department?.name || 'Others'); catMap.set(n, (catMap.get(n) || 0) + 1); });
  const cats = [...catMap.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  const rating = num(c.averageRating);
  const similar = (await cardRows({ id: { not: id }, city: c.city })).sort((a, b) => b.views - a.views).slice(0, 3);
  return {
    id: c.id, name: cleanDiagName(c.centerName) || 'Diagnostic Center', logo: c.logo, cover: c.coverImage, tagline: cleanDiagTagline(c.tagline), verified: true,
    about: m.about || '', address: cleanDiagAddress(c.address), city: cleanDiagName(c.city), area: c.area ? cleanDiagName(c.area) : c.area, phone: c.phone, helpline: c.helpline, email: c.email, website: c.website,
    isOpen: c.isOpen, openTime: c.openTime, closeTime: c.closeTime, open24: is24(c.openTime, c.closeTime), homeCollection: c.homeCollection, established: c.establishedYear,
    rating, reviews: c.totalReviews, views: c.viewCount, patients, badge: pickBadge(rating, c.totalReviews, c.viewCount, m.badge),
    highlights: m.highlights, gallery: m.gallery, faqs: m.faqs, tourVideoUrl: m.tourVideoUrl,
    lat: c.mapLat ?? null, lng: c.mapLng ?? null, international: m.international, certs: m.certs,
    branches: c.branches.map((b) => { const bCity = b.city ? cleanDiagName(b.city) : b.city; const bAddr = cleanDiagAddress(b.address).split(', ').filter((x) => x && x.toLowerCase() !== String(bCity || '').toLowerCase()).join(', '); return { ...b, name: cleanDiagName(b.name), address: bAddr || null, city: bCity }; }), cats, testTotal,
    tests: tests.map((t) => ({ id: t.id, code: t.code, name: t.name, cat: cleanDiagName(t.department?.name || 'Others'), sample: t.sampleType, fasting: t.fastingRequired, hours: t.reportingHours, price: num(t.price), home: t.homeCollection })),
    packages: pkgs.map((p) => ({ id: p.id, name: p.name, description: p.description, price: num(p.price), worth: p.items.reduce((a, i) => a + num(i.test.price), 0), items: p.items.map((i) => i.test.name) })),
    team: signers.map((s) => ({ ...s, name: cleanDiagText(s.name), photo: m.teamPhotos[s.id] || null })),
    dist, latest: latest.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, createdAt: r.createdAt.toISOString(), name: uBy.get(r.patientId)?.name || 'Patient', avatar: uBy.get(r.patientId)?.avatarUrl || null })),
    similar,
  };
}

/* Cached wrappers: the public pages are read-heavy and the data changes rarely. */
const cachedAllRows = unstable_cache(() => cardRows({}), ['diag-all-rows'], { revalidate: 120 });
export const getDiagnosticFilterOptions = unstable_cache(getFilterOptionsRaw, ['diag-filter-options'], { revalidate: 300 });
export const getDiagnosticDetail = unstable_cache(getDetailRaw, ['diag-detail'], { revalidate: 60 });
