import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import {
  DoctorSeoLanding, resolveLanding, landingTitle, landingDescription,
  MIN_INDEXABLE_DOCTORS,
} from "@/components/doctors/DoctorSeoLanding";
import { SITE_BASE, withPageQuery } from "@/lib/doctor-seo";

export const revalidate = 3600;

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const pageNo = (raw?: string) => Math.max(1, Math.floor(Number(raw)) || 1);
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
// Every non-page param (utm_*, ref...) survives alias / out-of-range
// redirects and pagination links; only ?page= itself is rewritten.
const preservedQuery = (sp: Record<string, string | string[] | undefined>) => {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (k === "page" || v === undefined) continue;
    for (const one of Array.isArray(v) ? v : [v]) params.append(k, one);
  }
  return params.toString();
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = pageNo(first((await searchParams).page));
  const hit = await resolveLanding("specialty", slug, page);
  if (!hit) return { title: { absolute: "Doctors | Tshastho" }, robots: { index: false, follow: false } };
  const baseTitle = landingTitle("specialty", hit.value);
  const title = page > 1 ? `${baseTitle} — পৃষ্ঠা ${page}` : baseTitle;
  const description = landingDescription("specialty", hit.value, hit.total);
  // Canonical keeps ?page= but never tracking params.
  const url = `${SITE_BASE}${withPageQuery(`/doctors/specialty/${hit.slug}`, undefined, page)}`;
  // Junk terms and thin pages are always noindex, whatever the count.
  const indexable = !hit.junk && hit.total >= MIN_INDEXABLE_DOCTORS;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title, description, url, type: "website", siteName: "Tshastho", locale: "bn_BD", images: ["/og-image.png"] },
    twitter: { card: "summary_large_image", title, description, images: ["/og-image.png"] },
  };
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const rawPage = first(sp.page);
  const page = pageNo(rawPage);
  const query = preservedQuery(sp);
  const hit = await resolveLanding("specialty", slug, page);
  if (!hit) notFound();
  const canonicalPath = `/doctors/specialty/${hit.slug}`;
  // Alias slug (medicine-specialist, chittagong...) -> one canonical URL,
  // pagination and tracking query preserved.
  if (slug.toLowerCase() !== hit.slug) {
    redirect(withPageQuery(canonicalPath, query, page));
  }
  if (page > hit.pages) redirect(withPageQuery(canonicalPath, query, hit.pages));
  // ?page=1 / ?page=02 / ?page=abc are duplicates of the bare URL.
  if (rawPage !== undefined && rawPage !== String(page)) {
    redirect(withPageQuery(canonicalPath, query, page));
  }
  return (
    <DoctorSeoLanding
      kind="specialty" value={hit.value} slug={hit.slug}
      doctors={hit.doctors} total={hit.total} page={hit.page} pages={hit.pages} query={query}
    />
  );
}
