import type { MetadataRoute } from "next";
import { SITE_BASE } from "@/lib/doctor-seo";

// NOTE: never add a bare "/doctor" disallow — robots matching is prefix
// based, so it would also block the public "/doctors" pages. "/doctor$"
// blocks only the exact private dashboard root; "/doctor/" its children.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/doctors", "/doctors/"],
        disallow: [
          "/api/",
          "/admin/",
          "/dashboard/",
          "/doctor$",
          "/doctor/",
          "/doctors/book",
          "/pharmacy/",
          "/diagnostic/",
          "/chat/",
          "/cart",
          "/checkout/",
          "/wallet/",
          "/profile/",
          "/settings/",
          "/notifications/",
          "/appointments/",
          "/prescriptions/",
          "/login",
          "/register",
          "/forgot-password",
          "/reset-password",
        ],
      },
    ],
    sitemap: `${SITE_BASE}/sitemap.xml`,
    host: SITE_BASE,
  };
}
