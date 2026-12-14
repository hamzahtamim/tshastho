import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

const BASE = "https://tshastho.com";
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const paths = ["", "/doctors", "/medicines", "/hospitals", "/diagnostics", "/blood-bank", "/about", "/faq", "/help", "/contact", "/privacy", "/terms"];
  const items: MetadataRoute.Sitemap = paths.map((p) => ({
    url: `${BASE}${p}`,
    lastModified: now,
    changeFrequency: p === "" ? "daily" : "weekly",
    priority: p === "" ? 1 : 0.7,
  }));
  try {
    const docs = await prisma.doctor.findMany({
      where: { OR: [{ claimStatus: "UNCLAIMED" }, { claimStatus: "PENDING" }, { user: { isActive: true } }] },
      select: { id: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
      take: 5000,
    });
    for (const d of docs) {
      items.push({ url: `${BASE}/doctors/${d.id}`, lastModified: d.updatedAt, changeFrequency: "weekly", priority: 0.6 });
    }
  } catch {}
  return items;
}
