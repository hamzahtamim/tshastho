import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import {
  SITE_BASE, PUBLIC_DOCTOR_WHERE, isBookableDoctor, isJunkDoctorName,
} from "@/lib/doctor-seo";
import { landingGroups, MIN_INDEXABLE_DOCTORS } from "@/components/doctors/DoctorSeoLanding";

export const revalidate = 3600;

// Every public doctor profile + indexable specialty/district landing pages.
// - URLs are deduped by canonical URL (alias specialties/districts and
//   static paths can never emit the same URL twice; the higher-priority /
//   fresher entry wins).
// - Junk specialties/districts, junk/test doctor names and KYC-REJECTED
//   profiles are excluded (their pages are noindex too).
// - lastModified comes from the real row (updatedAt), never "now".
// If doctors ever exceed ~45k, split with generateSitemaps().
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const byUrl = new Map<string, MetadataRoute.Sitemap[number]>();
  const add = (item: MetadataRoute.Sitemap[number]) => {
    const url = item.url.replace(/\/+$/, "") || SITE_BASE;
    const prev = byUrl.get(url);
    if (!prev) { byUrl.set(url, { ...item, url }); return; }
    const fresher =
      item.lastModified && prev.lastModified &&
      new Date(item.lastModified).getTime() > new Date(prev.lastModified).getTime();
    if ((item.priority || 0) > (prev.priority || 0) || fresher) {
      byUrl.set(url, { ...prev, ...item, url, priority: Math.max(item.priority || 0, prev.priority || 0) });
    }
  };

  const paths: { p: string; priority: number; freq: "daily" | "weekly" }[] = [
    { p: "", priority: 1, freq: "daily" },
    { p: "/doctors", priority: 0.9, freq: "daily" },
    { p: "/doctors/specialty", priority: 0.8, freq: "weekly" },
    { p: "/doctors/district", priority: 0.8, freq: "weekly" },
    { p: "/medicines", priority: 0.7, freq: "weekly" },
    { p: "/hospitals", priority: 0.7, freq: "weekly" },
    { p: "/diagnostics", priority: 0.7, freq: "weekly" },
    { p: "/blood-bank", priority: 0.7, freq: "weekly" },
    { p: "/blood-bank/donate", priority: 0.6, freq: "weekly" },
    { p: "/site-map", priority: 0.4, freq: "weekly" },
    { p: "/about", priority: 0.5, freq: "weekly" },
    { p: "/faq", priority: 0.5, freq: "weekly" },
    { p: "/help", priority: 0.5, freq: "weekly" },
    { p: "/contact", priority: 0.5, freq: "weekly" },
    { p: "/privacy", priority: 0.3, freq: "weekly" },
    { p: "/terms", priority: 0.3, freq: "weekly" },
  ];
  for (const { p, priority, freq } of paths) {
    add({ url: `${SITE_BASE}${p}`, changeFrequency: freq, priority });
  }

  try {
    const [docs, specialties, districts] = await Promise.all([
      prisma.doctor.findMany({
        where: PUBLIC_DOCTOR_WHERE as any,
        select: {
          id: true, updatedAt: true, claimStatus: true, userId: true,
          verificationStatus: true, fullName: true,
          user: { select: { name: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: 45000,
      }),
      landingGroups("specialty"),
      landingGroups("district"),
    ]);

    for (const g of specialties) {
      // Whitelist taxonomy only: junk/typo/degree specialty sitemap-e na.
      // Sob indexable specialty-i sitemap-e (count>=1) — age >=3 threshold-e
      // 30-tar moddhe matro 24-ta asto, baki 6-ta baad porto.
      if (g.junk || g.count < MIN_INDEXABLE_DOCTORS) continue;
      if (!/^[a-z][a-z-]*$/.test(g.slug)) continue;
      add({
        url: `${SITE_BASE}/doctors/specialty/${g.slug}`,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
    for (const g of districts) {
      if (g.junk || g.count < MIN_INDEXABLE_DOCTORS) continue;
      if (!/^[a-z][a-z-]*$/.test(g.slug)) continue;
      add({
        url: `${SITE_BASE}/doctors/district/${g.slug}`,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
    for (const d of docs as any[]) {
      if (d.verificationStatus === "REJECTED") continue; // noindex profile
      if (isJunkDoctorName(d)) continue; // test/junk listing
      add({
        url: `${SITE_BASE}/doctors/${d.id}`,
        lastModified: d.updatedAt,
        changeFrequency: "weekly",
        priority: isBookableDoctor(d) ? 0.7 : 0.5,
      });
    }
  } catch {
    // DB unreachable at build/request time: still serve the static sitemap.
  }
  return Array.from(byUrl.values());
}
