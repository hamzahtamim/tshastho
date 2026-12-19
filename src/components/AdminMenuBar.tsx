"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

/**
 * Super Admin menu bar — sudhu /admin page-gulote, sudhu SUPER_ADMIN/ADMIN login-e dekha jay.
 * Ambulance Control Room shoho prodhan admin section-gulote ek click-e jawa jay,
 * pending provider + searching booking-er live badge shoho.
 * Patient/doctor/hospital/public karo kachei eta dekha jabe na.
 */
const LINKS: [string, string][] = [
  ["🚑 Ambulance Control Room", "/admin/ambulance"],
  ["🏠 Home Care Control Room", "/admin/home-care"],
  ["🏥 Hospitals", "/admin/hospitals"],
  ["📊 Analytics", "/admin/analytics"],
  ["⚙️ Settings", "/admin/settings"],
];

export default function AdminMenuBar() {
  const path = usePathname() || "";
  const { user, loading } = useAuth();
  const [badge, setBadge] = useState(0);
  const [hcBadge, setHcBadge] = useState(0);
  const isAdminPage = path === "/admin" || path.startsWith("/admin/");
  const role = (user as any)?.role || (user as any)?.userRole;
  const isAdmin = role === "SUPER_ADMIN" || role === "ADMIN";

  useEffect(() => {
    if (!isAdminPage || !isAdmin) return;
    let alive = true;
    const load = () =>
      fetch("/api/ambulance/admin", { credentials: "include" })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (!alive || !j?.summary) return;
          setBadge((j.summary.pendingProviders || 0) + (j.summary.searching || 0));
        })
        .catch(() => {});
    load();
    const loadHc = () =>
      fetch("/api/home-care/admin", { credentials: "include" })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => { if (alive && j?.summary) setHcBadge((j.summary.pendingProviders || 0) + (j.summary.searching || 0) + (j.summary.openIncidents || 0)); })
        .catch(() => {});
    loadHc();
    const t = setInterval(() => { load(); loadHc(); }, 30000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [isAdminPage, isAdmin]);

  if (!isAdminPage || loading || !isAdmin) return null;

  return (
    <div className="sticky top-0 z-[60] bg-slate-900 text-white shadow-md" dir="ltr">
      <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-3 py-2 sm:px-4">
        <span className="me-2 shrink-0 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-black uppercase tracking-wide text-teal-300">
          Super Admin
        </span>
        {LINKS.map(([label, href]) => {
          const active = path === href || path.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-sm font-bold transition-colors ${
                active ? "bg-teal-500 text-white" : "text-slate-200 hover:bg-white/10 hover:text-white"
              }`}
            >
              {label}
              {((href === "/admin/ambulance" && badge > 0) || (href === "/admin/home-care" && hcBadge > 0)) && (
                <span className="absolute -end-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-black text-white ring-2 ring-slate-900">
                  {href === "/admin/home-care" ? (hcBadge > 99 ? "99+" : hcBadge) : badge > 99 ? "99+" : badge}
                </span>
              )}
            </Link>
          );
        })}
        <span className="ms-auto hidden shrink-0 ps-3 text-xs font-semibold text-slate-400 md:block">
          {(user as any)?.name || (user as any)?.email || ""}
        </span>
      </div>
    </div>
  );
}
