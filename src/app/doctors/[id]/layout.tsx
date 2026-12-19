import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  SITE_BASE, HOTLINE, isBookableDoctor, isJunkDoctorName, doctorDisplayName,
  doctorTitle, doctorDescription, doctorKeywords, doctorArea,
  doctorPrimarySpecialty, doctorPlace, doctorDistrictTerm,
  resolveDoctorFees, canonicalSpecialty, canonicalDistrict,
} from "@/lib/doctor-seo";

// Server-rendered SEO shell around the client profile page:
// unique Bangla+English metadata, canonical, OG/Twitter, Physician +
// Breadcrumb JSON-LD, and crawlable internal links to the specialty /
// district landing pages. aggregateRating is emitted ONLY from real,
// public DoctorReview rows — never from the cached counters alone,
// and never invented.
async function getDoc(id: string) {
  try {
    return await prisma.doctor.findUnique({
      where: { id },
      select: {
        id: true, userId: true, claimStatus: true, verificationStatus: true, fullName: true,
        specialty: true, degrees: true, district: true, experience: true,
        consultationFee: true, onlineFee: true, offlineFee: true,
        onlineAvailable: true, inPersonAvailable: true,
        chamberAddress: true, photoUrl: true, hospitalAffiliation: true,
        bio: true, languages: true, updatedAt: true,
        specialties: { select: { name: true, isPrimary: true } },
        chambers: {
          where: { isActive: true },
          orderBy: { isPrimary: "desc" },
          select: { name: true, address: true, area: true, city: true, defaultFee: true, isPrimary: true, isActive: true },
        },
        user: { select: { name: true, avatarUrl: true, isActive: true, role: true } },
      },
    });
  } catch {
    return null;
  }
}

async function getRealReviews(doctorId: string) {
  try {
    const [agg, recent] = await Promise.all([
      prisma.doctorReview.aggregate({
        where: { doctorId, isPublic: true },
        _avg: { rating: true },
        _count: { rating: true },
      }),
      prisma.doctorReview.findMany({
        where: { doctorId, isPublic: true },
        orderBy: { createdAt: "desc" },
        take: 3,
        select: {
          rating: true, comment: true, createdAt: true,
          patient: { select: { name: true } },
        },
      }),
    ]);
    return { avg: agg._avg.rating, count: agg._count.rating, recent };
  } catch {
    return { avg: null, count: 0, recent: [] as any[] };
  }
}

function isIndexable(d: any): boolean {
  if (!d) return false;
  // KYC-rejected and junk/test profiles never rank.
  if (d.verificationStatus === "REJECTED" || isJunkDoctorName(d)) return false;
  if (d.claimStatus === "UNCLAIMED" || d.claimStatus === "PENDING") return true;
  return d.claimStatus === "CLAIMED" && !!d.userId && d.user?.isActive === true;
}

export async function generateMetadata(
  { params }: { params: Promise<{ id: string }> }
): Promise<Metadata> {
  const { id } = await params;
  const d: any = await getDoc(id);
  if (!d) {
    return { title: { absolute: "Doctor | Tshastho" }, robots: { index: false, follow: false } };
  }
  if (!isIndexable(d)) {
    // KYC-rejected/junk profile noindex thakbe, kintu browser tab/share-e
    // generic "Doctor | Tshastho" na — naam/specialty/jayga shoho title.
    const t = doctorTitle(d);
    return {
      title: { absolute: t },
      description: doctorDescription(d),
      alternates: { canonical: `${SITE_BASE}/doctors/${d.id}` },
      robots: { index: false, follow: false },
      openGraph: { title: t, description: doctorDescription(d), type: "profile", siteName: "Tshastho" },
      twitter: { card: "summary", title: t, description: doctorDescription(d) },
    };
  }
  // Title metadata contract: Name | Specialty | Place | Tshastho
  // (doctorTitle never drops name/specialty/place to fit length).
  const title = doctorTitle(d);
  const description = doctorDescription(d);
  const url = `${SITE_BASE}/doctors/${d.id}`;
  const img = d.photoUrl || d.user?.avatarUrl || "/og-image.png";
  const spec = doctorPrimarySpecialty(d);
  const place = doctorPlace(d);
  const imgAlt = [doctorDisplayName(d), spec.junk ? "" : spec.label, place.label]
    .filter(Boolean)
    .join(", ");
  return {
    // absolute: root layout template would otherwise append "- Tshastho" twice
    title: { absolute: title },
    description,
    keywords: doctorKeywords(d),
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title, description, url, type: "profile", siteName: "Tshastho",
      locale: "bn_BD", images: [{ url: img, alt: imgAlt }],
    },
    twitter: { card: "summary_large_image", title, description, images: [img] },
  };
}

export default async function DoctorLayout(
  { children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const d: any = await getDoc(id);
  if (!d || !isIndexable(d)) return <>{children}</>;

  // Claimed alone is not bookable: booking CTA/price/ReserveAction only
  // when the profile is claimed AND KYC-approved (VERIFIED) by admin.
  const bookable = isBookableDoctor(d);
  const name = doctorDisplayName(d);
  const url = `${SITE_BASE}/doctors/${d.id}`;
  const area = doctorArea(d);
  const fees = resolveDoctorFees(d);
  const primaryChamber = d.chambers?.[0];
  const { avg, count, recent } = await getRealReviews(d.id);
  const hasRealRating = count > 0 && avg != null && Number(avg) > 0;

  const physician: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": "Physician",
    "@id": url,
    name,
    url,
    description: doctorDescription(d),
    medicalSpecialty: Array.from(
      new Set(
        [d.specialty, ...(d.specialties || []).map((s: any) => s.name)]
          .map((x: any) => canonicalSpecialty(x))
          .filter((x: any) => !x.junk)
          .map((x: any) => x.label)
      )
    ),
    image: d.photoUrl || d.user?.avatarUrl || undefined,
    // Platform hotline, not the doctor's personal number.
    telephone: HOTLINE,
    address: {
      "@type": "PostalAddress",
      streetAddress: primaryChamber?.address || d.chamberAddress || undefined,
      addressLocality: area || undefined,
      addressRegion: d.district || undefined,
      addressCountry: "BD",
    },
    areaServed: { "@type": "Country", name: "Bangladesh" },
    isPartOf: { "@type": "Organization", name: "Tshastho", url: SITE_BASE },
  };
  if (d.hospitalAffiliation) {
    physician.worksFor = { "@type": "Hospital", name: String(d.hospitalAffiliation).trim() };
  }
  if (d.languages) {
    physician.knowsLanguage = String(d.languages).split(/[,/]/).map((s) => s.trim()).filter(Boolean);
  }
  if (bookable && fees.display) physician.priceRange = `৳${fees.display}`;
  if (bookable) {
    physician.potentialAction = {
      "@type": "ReserveAction",
      target: { "@type": "EntryPoint", urlTemplate: url, inLanguage: "bn-BD" },
      result: { "@type": "Reservation", name: `Appointment with ${name}` },
    };
  }
  // Honest ratings only: real public reviews, counted live.
  if (hasRealRating) {
    physician.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: Number(avg).toFixed(1),
      reviewCount: count,
      bestRating: 5,
      worstRating: 1,
    };
    if (recent.length) {
      physician.review = recent.map((r: any) => ({
        "@type": "Review",
        author: { "@type": "Person", name: r.patient?.name || "Patient" },
        datePublished: new Date(r.createdAt).toISOString().slice(0, 10),
        reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
        ...(r.comment ? { reviewBody: String(r.comment).slice(0, 500) } : {}),
      }));
    }
  }

  // Same specialty the title uses (relation fallback included), so the
  // breadcrumb/nav link always matches the titled specialty.
  const specTerm = doctorPrimarySpecialty(d);
  // District nav link uses the same district (incl. chamber-city
  // fallback) as the title place segment.
  const distTerm = doctorDistrictTerm(d) || canonicalDistrict(d.district);
  const specSlug = specTerm.junk ? "" : specTerm.slug;
  const districtSlug = distTerm.junk ? "" : distTerm.slug;
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Tshastho", item: SITE_BASE },
      { "@type": "ListItem", position: 2, name: "ডাক্তার / Doctors", item: `${SITE_BASE}/doctors` },
      ...(specSlug
        ? [{ "@type": "ListItem", position: 3, name: `${specTerm.bn} / ${specTerm.label}`, item: `${SITE_BASE}/doctors/specialty/${specSlug}` }]
        : []),
      { "@type": "ListItem", position: specSlug ? 4 : 3, name, item: url },
    ],
  };

  const ld = (obj: any) => ({
    __html: JSON.stringify(obj).replace(/</g, "\\u003c"),
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(physician)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(breadcrumb)} />
      {children}
      {/* Crawlable internal links (server-rendered on every profile) */}
      <nav aria-label="Related doctors" className="mx-auto w-full max-w-6xl px-4 pb-10 pt-2 text-sm text-slate-600">
        <p className="flex flex-wrap gap-x-4 gap-y-2">
          <Link className="font-semibold text-teal-700 hover:underline" href="/doctors">
            সব ডাক্তার / All doctors
          </Link>
          {specSlug && (
            <Link className="font-semibold text-teal-700 hover:underline" href={`/doctors/specialty/${specSlug}`}>
              {specTerm.bn} ডাক্তার / {specTerm.label} doctors
            </Link>
          )}
          {districtSlug && (
            <Link className="font-semibold text-teal-700 hover:underline" href={`/doctors/district/${districtSlug}`}>
              {distTerm.bn}র ডাক্তার / Doctors in {distTerm.label}
            </Link>
          )}
          {specSlug && districtSlug && (
            <Link className="font-semibold text-teal-700 hover:underline" href={`/doctors?specialty=${encodeURIComponent(specTerm.label)}&city=${encodeURIComponent(distTerm.label)}`}>
              {distTerm.bn}তে {specTerm.bn}
            </Link>
          )}
        </p>
      </nav>
    </>
  );
}
