import Link from "next/link";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import {
  SITE_BASE, PUBLIC_DOCTOR_WHERE, doctorDisplayName, canonicalSpecialty,
  canonicalDistrict, specialtyVariants, districtVariants, doctorDistrictTerm,
  withPageQuery,
  resolveDoctorFees, isBookableDoctor, isJunkDoctorName,
} from "@/lib/doctor-seo";

// Server-rendered specialty / district landing pages for internal linking
// + search. Rules:
// - Aliases merge to ONE canonical slug ("Medicine Specialist" and
//   "Internal Medicine" are both /doctors/specialty/medicine).
// - Counts are EXACT distinct doctors matching the same rule the list
//   uses (primary specialty OR a listed specialty), never groupBy-primary
//   for the count and primary+secondary for the list.
// - Junk specialties/districts ("Doctor", "Test"...) render but stay
//   noindex and out of the hub + sitemap.
// - Lists paginate (24/page); a district with 500 doctors is no longer
//   silently truncated at 100 with a wrong total in the description.
// - District falls back to the primary active chamber's city when the
//   profile district is empty/junk (doctorDistrictTerm), so directory
//   doctors with only a chamber city still appear on their district
//   page; a valid profile district always wins over chamber cities.
// 1: sob indexable specialty/district landing-i index + sitemap-e jabe
// (age 3 thakay 30 specialty-r moddhe matro 24-ta sitemap-e asto).
export const MIN_INDEXABLE_DOCTORS = 1;
export const LANDING_PAGE_SIZE = 24;

export type LandingKind = "specialty" | "district";
export interface LandingGroup {
  value: string; // canonical label
  slug: string;
  bn: string;
  count: number; // exact distinct doctors
  junk: boolean;
  variants: string[]; // raw DB spellings seen for this slug
  // District only: raw profile-district values ("" / junk like "Test")
  // of doctors who reached this page via chamber-city fallback. The
  // list query replays exactly these so count and list stay identical.
  fallbackDistricts?: string[];
}

export const landingGroups = cache(async (kind: LandingKind): Promise<LandingGroup[]> => {
  try {
    const rows = await prisma.doctor.findMany({
      where: PUBLIC_DOCTOR_WHERE as any,
      select: {
        id: true, specialty: true, district: true,
        ...(kind === "specialty"
          ? { specialties: { select: { name: true } } }
          : {
              chambers: {
                where: { isActive: true },
                select: { city: true, isPrimary: true, isActive: true },
              },
            }),
      } as any,
    });
    const bySlug = new Map<string, LandingGroup & { ids: Set<string> }>();
    const add = (
      raw: string | null | undefined,
      doctorId: string,
      extra?: { variant?: string | null; fallbackDistrict?: string },
    ) => {
      if (!raw || !String(raw).trim()) return;
      const term = kind === "specialty" ? canonicalSpecialty(raw) : canonicalDistrict(raw);
      if (!term.slug) return;
      let g = bySlug.get(term.slug);
      if (!g) {
        g = { value: term.label, slug: term.slug, bn: term.bn, count: 0, junk: term.junk, variants: [], fallbackDistricts: [], ids: new Set() };
        bySlug.set(term.slug, g);
      }
      g.ids.add(doctorId);
      // Keep the raw DB spelling untrimmed: the list query matches it
      // with Prisma equals, which a trimmed variant would miss when the
      // stored value carries stray spaces.
      const v = String(extra?.variant ?? raw);
      if (v.trim() && !g.variants.includes(v)) g.variants.push(v);
      if (extra?.fallbackDistrict !== undefined && !g.fallbackDistricts!.includes(extra.fallbackDistrict)) {
        g.fallbackDistricts!.push(extra.fallbackDistrict);
      }
    };
    for (const r of rows as any[]) {
      if (kind === "specialty") {
        add(r.specialty, r.id);
        for (const s of r.specialties || []) add(s.name, r.id);
      } else {
        // Profile district, else primary active chamber city.
        const term = doctorDistrictTerm(r);
        if (!term) continue;
        const own = canonicalDistrict(r.district);
        if (!own.junk && own.slug) {
          add(r.district, r.id);
        } else {
          // Record every chamber spelling of this district so the list
          // query below matches this doctor however the city was typed.
          const cities = (r.chambers || [])
            .filter((c: any) => canonicalDistrict(c?.city).slug === term.slug)
            .map((c: any) => c.city);
          for (const city of cities.length ? cities : [term.label]) {
            add(term.label, r.id, {
              variant: city,
              fallbackDistrict: String(r.district || ""),
            });
          }
        }
      }
    }
    return Array.from(bySlug.values())
      .map(({ ids, ...g }) => ({ ...g, count: ids.size }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  } catch {
    return [];
  }
});

function landingWhere(kind: LandingKind, group: LandingGroup) {
  // Match every known spelling of the canonical term, not only spellings
  // already seen in the DB, so the count/list stay exact as data grows.
  const known = kind === "specialty" ? specialtyVariants(group.slug) : districtVariants(group.slug);
  const variants = Array.from(new Set([...group.variants, ...known]));
  const eq = (v: string) => ({ equals: v, mode: "insensitive" as const });
  const districtWhere = () => {
    const byProfile = variants.map((v) => ({ district: eq(v) }));
    const fallback = group.fallbackDistricts || [];
    if (!fallback.length) return { OR: byProfile };
    // Chamber fallback, replayed exactly as landingGroups counted it:
    // profile district empty or one of the junk values seen on fallback
    // doctors, AND an active chamber in this district. A doctor whose
    // profile district is a different real district never matches here
    // just because a chamber sits in this one.
    return {
      OR: [
        ...byProfile,
        {
          AND: [
            {
              OR: [
                { district: null },
                { district: "" },
                ...fallback.filter(Boolean).map((v) => ({ district: eq(v) })),
              ],
            },
            {
              chambers: {
                some: { isActive: true, OR: variants.map((v) => ({ city: eq(v) })) },
              },
            },
          ],
        },
      ],
    };
  };
  return {
    AND: [
      PUBLIC_DOCTOR_WHERE as any,
      kind === "specialty"
        ? { OR: variants.flatMap((v) => [{ specialty: eq(v) }, { specialties: { some: { name: eq(v) } } }]) }
        : districtWhere(),
    ],
  } as any;
}

export const resolveLanding = cache(async (kind: LandingKind, slug: string, page = 1) => {
  const groups = await landingGroups(kind);
  // Alias slugs resolve to the canonical page: medicine-specialist,
  // internal-medicine, chittagong... all land on the one true slug.
  const wanted = kind === "specialty"
    ? canonicalSpecialty(slug.replace(/-/g, " ")).slug
    : canonicalDistrict(slug.replace(/-/g, " ")).slug;
  const hit = groups.find((g) => g.slug === wanted || g.slug === slug.toLowerCase());
  if (!hit) return null;
  const where = landingWhere(kind, hit);
  const safePage = Math.max(1, Math.floor(page) || 1);
  let doctors: any[] = [];
  let total = hit.count;
  try {
    const [count, rows] = await Promise.all([
      prisma.doctor.count({ where }),
      prisma.doctor.findMany({
        where,
        orderBy: [{ averageRating: "desc" }, { totalReviews: "desc" }, { id: "asc" }] as any,
        skip: (safePage - 1) * LANDING_PAGE_SIZE,
        take: LANDING_PAGE_SIZE,
        select: {
          id: true, userId: true, claimStatus: true, verificationStatus: true,
          fullName: true, specialty: true, degrees: true, district: true,
          experience: true, consultationFee: true, onlineFee: true,
          offlineFee: true, onlineAvailable: true, inPersonAvailable: true,
          photoUrl: true, hospitalAffiliation: true, chamberAddress: true,
          averageRating: true, totalReviews: true,
          chambers: {
            where: { isActive: true },
            orderBy: { isPrimary: "desc" },
            select: { name: true, area: true, city: true, defaultFee: true, isPrimary: true, isActive: true },
          },
          user: { select: { name: true, avatarUrl: true } },
        },
      }),
    ]);
    total = count; // exact, same where as the list
    doctors = rows.filter((d: any) => !isJunkDoctorName(d));
  } catch {
    doctors = [];
  }
  const pages = Math.max(1, Math.ceil(total / LANDING_PAGE_SIZE));
  return { ...hit, count: total, total, doctors, page: Math.min(safePage, pages), pages };
});

export function landingTitle(kind: LandingKind, value: string): string {
  const term = kind === "specialty" ? canonicalSpecialty(value) : canonicalDistrict(value);
  if (kind === "specialty") {
    const bnPart = term.bn !== term.label && !term.bn.includes(term.label) ? `${term.bn} ডাক্তার` : `${term.label} ডাক্তার`;
    return `${bnPart} | ${term.label} Doctors in Bangladesh — অ্যাপয়েন্টমেন্ট | Tshastho`;
  }
  const bnPart = term.bn !== term.label ? `${term.bn}র ডাক্তার` : `${term.label}র ডাক্তার`;
  return `${bnPart} | Doctors in ${term.label}, Bangladesh — অ্যাপয়েন্টমেন্ট | Tshastho`;
}

export function landingDescription(kind: LandingKind, value: string, count: number): string {
  const term = kind === "specialty" ? canonicalSpecialty(value) : canonicalDistrict(value);
  // Honest copy: beshirbhag profile directory listing — fee/booking
  // sudhu KYC-verified doctor-er khetrei. Sobar khetre fee/chamber/
  // booking-er protishruti dewa jabe na.
  return kind === "specialty"
    ? `Tshastho-তে ${count} জন ${term.bn}${term.bn !== term.label ? ` (${term.label})` : ""} বিশেষজ্ঞের প্রোফাইল দেখুন। KYC-যাচাইকৃত ডাক্তারের ক্ষেত্রে ফি দেখে অনলাইনে অ্যাপয়েন্টমেন্ট বুক করা যাবে; বাকিরা তথ্যের জন্য তালিকাভুক্ত। Find ${term.label} doctors in Bangladesh on Tshastho — online booking is available only with KYC-verified doctors.`
    : `Tshastho-তে ${term.bn}র ${count} জন ডাক্তারের প্রোফাইল ও বিশেষজ্ঞতা দেখুন। KYC-যাচাইকৃত ডাক্তারের ক্ষেত্রে ফি দেখে অনলাইনে অ্যাপয়েন্টমেন্ট বুক করা যাবে; বাকিরা তথ্যের জন্য তালিকাভুক্ত। Find doctors in ${term.label}, Bangladesh on Tshastho — online booking is available only with KYC-verified doctors.`;
}

export function DoctorSeoLanding({
  kind, value, slug, doctors, total, page = 1, pages = 1, query = "",
}: {
  kind: LandingKind; value: string; slug?: string; doctors: any[];
  total?: number; page?: number; pages?: number;
  // Non-page query string from the request (utm_*, ref...), preserved
  // across pagination links; the canonical/JSON-LD URL stays clean.
  query?: string;
}) {
  const term = kind === "specialty" ? canonicalSpecialty(value) : canonicalDistrict(value);
  const pageSlug = slug || term.slug;
  const url = `${SITE_BASE}${withPageQuery(`/doctors/${kind}/${pageSlug}`, undefined, page)}`;
  const exactTotal = total ?? doctors.length;
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: landingTitle(kind, value),
    url,
    numberOfItems: exactTotal,
    itemListElement: doctors.map((d, i) => ({
      "@type": "ListItem",
      position: (page - 1) * LANDING_PAGE_SIZE + i + 1,
      name: doctorDisplayName(d),
      url: `${SITE_BASE}/doctors/${d.id}`,
    })),
  };
  const otherKind: LandingKind = kind === "specialty" ? "district" : "specialty";
  const pageHref = (n: number) => withPageQuery(`/doctors/${kind}/${pageSlug}`, query, n);
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList).replace(/</g, "\\u003c") }}
      />
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-500">
        <Link href="/doctors" className="font-semibold text-teal-700 hover:underline">ডাক্তার / Doctors</Link>
        {" › "}
        <Link href={`/doctors/${kind}`} className="font-semibold text-teal-700 hover:underline">
          {kind === "specialty" ? "বিশেষজ্ঞতা / Specialties" : "জেলা / Districts"}
        </Link>
        {" › "}
        <span>{term.bn}</span>
      </nav>
      <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">
        {kind === "specialty"
          ? `${term.bn} ডাক্তার — ${term.label} Doctors`
          : `${term.bn}র ডাক্তার — Doctors in ${term.label}`}
      </h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
        {landingDescription(kind, value, exactTotal)}
      </p>
      <p className="mt-1 text-sm font-semibold text-slate-700">মোট {exactTotal} জন ডাক্তার{pages > 1 ? ` · পৃষ্ঠা ${page}/${pages}` : ""}</p>
      <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">
        ফি ও অনলাইন বুকিং শুধু KYC-যাচাইকৃত ডাক্তারের প্রোফাইলে দেখানো হয়। চেম্বারের তথ্য ডাক্তারের দেওয়া তালিকা অনুযায়ী — যাওয়ার আগে প্রোফাইলে যাচাই করুন।
        {kind === "district" ? " সব জেলায় এখনো ডাক্তার তালিকাভুক্ত নেই; যেসব জেলায় তালিকা আছে শুধু সেগুলোই জেলা পৃষ্ঠায় দেখানো হয়।" : ""}
      </p>

      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {doctors.map((d) => {
          const fees = resolveDoctorFees(d);
          const bookable = isBookableDoctor(d);
          const spec = canonicalSpecialty(d.specialty);
          // Same fallback as the district grouping: chamber city when
          // the profile district is empty/junk.
          const dist = doctorDistrictTerm(d);
          const rating = Number(d.averageRating || 0);
          const reviews = Number(d.totalReviews || 0);
          return (
            <li key={d.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <Link href={`/doctors/${d.id}`} className="font-bold text-slate-900 hover:text-teal-700">
                {doctorDisplayName(d)}
              </Link>
              <p className="mt-1 text-sm text-slate-600">
                {spec.junk ? "ডাক্তার" : `${spec.bn}${spec.bn !== spec.label ? ` (${spec.label})` : ""}`}
                {d.degrees ? ` · ${d.degrees}` : ""}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {[d.hospitalAffiliation, dist && !dist.junk ? dist.bn : ""].filter(Boolean).join(" · ")}
              </p>
              {(d.chambers || []).filter((c: any) => c?.isActive !== false && c?.name).slice(0, 1).map((c: any) => (
                <p key={c.name} className="mt-1 text-sm text-slate-500">
                  চেম্বার: {c.name}{c.area ? `, ${c.area}` : ""}{c.city ? `, ${c.city}` : ""}
                </p>
              ))}
              {!bookable && (
                <p className="mt-1 text-xs font-semibold text-amber-700">অনলাইন বুকিং এখনো চালু নয় — প্রোফাইলটি তথ্যের জন্য</p>
              )}
              <p className="mt-2 flex flex-wrap gap-x-3 text-sm font-semibold text-slate-700">
                {bookable && fees.label ? <span>ফি {fees.label}</span> : null}
                {reviews > 0 && rating > 0 ? <span>★ {rating.toFixed(1)} ({reviews} রিভিউ)</span> : null}
                {Number(d.experience) > 0 ? <span>{Number(d.experience)} বছরের অভিজ্ঞতা</span> : null}
              </p>
              <Link href={`/doctors/${d.id}`} className="mt-3 inline-block text-sm font-bold text-teal-700 hover:underline">
                {bookable ? "প্রোফাইল ও অ্যাপয়েন্টমেন্ট →" : "প্রোফাইল দেখুন →"}
              </Link>
            </li>
          );
        })}
      </ul>
      {doctors.length === 0 && (
        <p className="mt-6 text-sm text-slate-500">এখনো কোনো ডাক্তার তালিকাভুক্ত নেই।</p>
      )}

      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center gap-2 text-sm">
          {page > 1 && (
            <Link href={pageHref(page - 1)} rel="prev" className="rounded-xl border border-slate-200 px-3 py-2 font-semibold text-teal-700 hover:underline">← আগের পৃষ্ঠা</Link>
          )}
          {Array.from({ length: pages }, (_, i) => i + 1)
            .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2)
            .map((n, i, arr) => (
              <span key={n} className="flex items-center gap-2">
                {i > 0 && arr[i - 1] !== n - 1 && <span className="text-slate-400">…</span>}
                {n === page ? (
                  <span aria-current="page" className="rounded-xl bg-teal-700 px-3 py-2 font-bold text-white">{n}</span>
                ) : (
                  <Link href={pageHref(n)} className="rounded-xl border border-slate-200 px-3 py-2 font-semibold text-teal-700 hover:underline">{n}</Link>
                )}
              </span>
            ))}
          {page < pages && (
            <Link href={pageHref(page + 1)} rel="next" className="rounded-xl border border-slate-200 px-3 py-2 font-semibold text-teal-700 hover:underline">পরের পৃষ্ঠা →</Link>
          )}
        </nav>
      )}

      <p className="mt-8 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <Link href="/doctors" className="font-semibold text-teal-700 hover:underline">সব ডাক্তার / All doctors</Link>
        <Link href={`/doctors/${otherKind}`} className="font-semibold text-teal-700 hover:underline">
          {otherKind === "specialty" ? "বিশেষজ্ঞতা অনুযায়ী ডাক্তার" : "জেলা অনুযায়ী ডাক্তার"}
        </Link>
      </p>
    </main>
  );
}

export async function DoctorSeoHub({ kind }: { kind: LandingKind }) {
  // Junk terms never appear in the hub (they stay noindex orphans).
  const groups = (await landingGroups(kind)).filter((g) => !g.junk);
  const totalDoctors = groups.reduce((s, g) => s + g.count, 0);
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">
        {kind === "specialty" ? "বিশেষজ্ঞতা অনুযায়ী ডাক্তার — Doctors by Specialty" : "জেলা অনুযায়ী ডাক্তার — Doctors by District"}
      </h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
        {kind === "specialty"
          ? "বিশেষজ্ঞতা বেছে ডাক্তারের প্রোফাইল দেখুন। ফি ও অনলাইন বুকিং শুধু KYC-যাচাইকৃত ডাক্তারের ক্ষেত্রে চালু; বাকি প্রোফাইল তথ্যের জন্য তালিকাভুক্ত।"
          : "জেলা বেছে ডাক্তারের প্রোফাইল দেখুন। ফি ও অনলাইন বুকিং শুধু KYC-যাচাইকৃত ডাক্তারের ক্ষেত্রে চালু; বাকি প্রোফাইল তথ্যের জন্য তালিকাভুক্ত।"}
      </p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => (
          <li key={g.slug} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <Link href={`/doctors/${kind}/${g.slug}`} className="font-bold text-slate-900 hover:text-teal-700">
              {g.bn !== g.value ? `${g.bn} — ${g.value}` : g.value}
            </Link>
            <p className="mt-1 text-sm text-slate-500">{g.count} জন ডাক্তার</p>
          </li>
        ))}
      </ul>
      {kind === "district" && groups.length > 0 && (
        <p className="mt-6 max-w-3xl text-xs leading-5 text-slate-500">
          কভারেজ নোট: এখন পর্যন্ত {groups.length}টি জেলায় ডাক্তার তালিকাভুক্ত আছেন। বাংলাদেশের সব জেলায় এখনো তালিকা নেই — আপনার জেলা না থাকলে সব ডাক্তার পৃষ্ঠা থেকে খুঁজুন, অথবা জরুরি অবস্থায় 999-এ কল করুন।
        </p>
      )}
      {groups.length === 0 && <p className="mt-6 text-sm text-slate-500">এখনো কোনো তালিকা নেই।</p>}
      <p className="mt-8 text-sm">
        <Link href="/doctors" className="font-semibold text-teal-700 hover:underline">সব ডাক্তার / All doctors</Link>
        {kind === "district" && totalDoctors > 0 ? <span className="text-slate-400"> · জেলাভিত্তিক মোট {totalDoctors} জন</span> : null}
      </p>
    </main>
  );
}
