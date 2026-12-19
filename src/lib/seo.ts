import type { Metadata } from "next";

const BASE = "https://tshastho.com";

// One title, one brand suffix: callers that already end with "| Tshastho"
// (or "- Tshastho", twice) get normalised instead of duplicated, and the
// absolute title stops the root layout template appending it again.
export function cleanTitle(title: string): string {
  let t = String(title || "").replace(/\s+/g, " ").trim();
  t = t.replace(/(\s*[|\-–—]\s*Tshastho\s*)+$/i, "").trim();
  return t ? `${t} | Tshastho` : "Tshastho";
}

export function pageMeta(
  title: string,
  description: string,
  path: string,
  opts: { index?: boolean } = {}
): Metadata {
  const clean = cleanTitle(title);
  const cleanPath = ("/" + String(path || "").replace(/^\/+/, "")).replace(/\/+$/, "") || "/";
  const url = cleanPath === "/" ? BASE : `${BASE}${cleanPath}`;
  const index = opts.index !== false;
  return {
    title: { absolute: clean },
    description,
    alternates: { canonical: url },
    robots: index ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title: clean, description, url, siteName: "Tshastho", type: "website", locale: "bn_BD", images: ["/og-image.png"] },
    twitter: { card: "summary_large_image", title: clean, description, images: ["/og-image.png"] },
  };
}
