"use client";

import { Pencil, Bell, Building2 } from "lucide-react";
import BranchSwitcher from "@/components/diagnostic/BranchSwitcher";

import Link from "next/link";
import { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { installPinFetch } from "@/lib/diagnostic/pinFetch";
import { Package, LayoutDashboard, TestTube, LogOut, ClipboardPlus, Receipt, Stethoscope, FlaskConical, BadgeCheck, Palette, Wallet, Banknote, CalendarCheck, Fingerprint, CalendarOff, Users } from "lucide-react";

const NAV = [
  { href: "/diagnostic", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/diagnostic/reception", icon: ClipboardPlus, label: "Reception" },
  { href: "/diagnostic/orders", icon: Receipt, label: "Orders" },
  { href: "/diagnostic/lab", icon: FlaskConical, label: "Lab" },
  { href: "/diagnostic/referrers", icon: Stethoscope, label: "Doctors & Agents" },
  { href: "/diagnostic/commission", icon: Wallet, label: "Commission" },
  { href: "/diagnostic/commission/orders", icon: Wallet, label: "Order Commission" },
  { href: "/diagnostic/commission/pay", icon: Wallet, label: "Order Pay" },
  { href: "/diagnostic/snippets", icon: Pencil, label: "Snippets (F3)" },
  { href: "/diagnostic/dues", icon: Pencil, label: "Baki / Due" },
  { href: "/diagnostic/qc", icon: Pencil, label: "Lab QC" },
  { href: "/diagnostic/corporate", icon: Pencil, label: "Corporate Billing" },
  { href: "/diagnostic/doctors", icon: Pencil, label: "Chamber Doctors" },
  { href: "/diagnostic/serial", icon: Pencil, label: "Doctor Serial" },
  { href: "/diagnostic/doctor-rent", icon: Pencil, label: "Doctor Rent" },
  { href: "/diagnostic/analyzers", icon: Pencil, label: "Analyzers" },
  { href: "/diagnostic/referrer-portal", icon: Pencil, label: "Referrer Portal" },
  { href: "/diagnostic/report-templates", icon: Pencil, label: "Report Templates" },
  { href: "/diagnostic/accounts", icon: Banknote, label: "Accounts" },
  { href: "/diagnostic/finance", icon: Banknote, label: "Finance" },
  { href: "/diagnostic/tests", icon: TestTube, label: "Tests" },
  { href: "/diagnostic/bookings", icon: CalendarCheck, label: "Bookings" },
  { href: "/diagnostic/packages", icon: Package, label: "Packages" },
  { href: "/diagnostic/signers", icon: BadgeCheck, label: "Signatories" },
  { href: "/diagnostic/settings", icon: Palette, label: "Branding" },
  { href: "/diagnostic/letterhead", icon: Palette, label: "Letterhead" },
  { href: "/diagnostic/staff", icon: Users, label: "Staff" },
  { href: "/diagnostic/branches", icon: Building2, label: "Branches" },
  { href: "/diagnostic/import", icon: Building2, label: "📥 Data Import" },
  { href: "/diagnostic/hr", icon: CalendarCheck, label: "Staff HR" },
  { href: "/diagnostic/attendance", icon: Fingerprint, label: "Attendance" },
  { href: "/diagnostic/leave", icon: CalendarOff, label: "My Leave" },
  { href: "/diagnostic/payslips", icon: Wallet, label: "My Payslip" },
  { href: "/diagnostic/performance", icon: BadgeCheck, label: "My Performance" },
  { href: "/diagnostic/notices", icon: Bell, label: "Notices" },
  { href: "/diagnostic/swaps", icon: CalendarCheck, label: "Shift Swap" },
  { href: "/diagnostic/my-hr", icon: BadgeCheck, label: "My HR" },
  { href: "/diagnostic/inventory", icon: Package, label: "Inventory" },
  { href: "/diagnostic/online-payments", icon: BadgeCheck, label: "Online Pay" },
  { href: "/diagnostic/payment-setup", icon: Banknote, label: "Payment setup" },
  { href: "/diagnostic/patients", icon: Users, label: "Patients" },
  { href: "/diagnostic/reports", icon: Receipt, label: "Reports" },
  { href: "/diagnostic/account-settings", icon: Palette, label: "Settings" },
  { href: "/diagnostic/help", icon: BadgeCheck, label: "Help & Support" },
];

export default function DiagnosticNav() {
  const pathNow = usePathname();
  const [unreadNotices, setUnreadNotices] = useState(0);
  useEffect(() => {
    fetch("/api/diagnostic/hr/notices?mine=1", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setUnreadNotices(Number(d?.unread) || 0))
      .catch(() => {});
  }, [pathNow]);
  useEffect(() => { installPinFetch(); }, []);
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [perms, setPerms] = useState<string[] | null>(null);
  useEffect(() => {
    if (user?.role !== "DIAGNOSTIC_STAFF") return;
    fetch("/api/diagnostic/staff/me", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setPerms(d.success && Array.isArray(d.perms) ? d.perms : []))
      .catch(() => setPerms([])); // fail holeo skeleton atke thakbe na
  }, [user?.role]);
  const NEED: Record<string, string[] | "owner"> = {
    "/diagnostic/reception": ["orders.create"],
    "/diagnostic/orders": ["orders.view"],
    "/diagnostic/lab": ["lab.enter", "lab.verify", "sample.collect"],
    "/diagnostic/referrers": ["referrers.manage"],
    "/diagnostic/commission": "owner",
    "/diagnostic/commission/orders": "owner",
    "/diagnostic/commission/pay": "owner",
    "/diagnostic/snippets": "owner",
    "/diagnostic/dues": ["orders.view"],
    "/diagnostic/qc": ["lab.enter"],
    "/diagnostic/corporate": "owner",
  "/diagnostic/doctors": "owner",
  "/diagnostic/serial": ["orders.create"],
  "/diagnostic/doctor-rent": "owner",
  "/diagnostic/analyzers": "owner",
    "/diagnostic/referrer-portal": "owner",
    "/diagnostic/report-templates": "owner",
    "/diagnostic/accounts": "owner",
    "/diagnostic/finance": "owner",
    "/diagnostic/payment-setup": "owner",
    "/diagnostic/online-payments": ["payments.take"],
    "/diagnostic/tests": "owner",
  "/diagnostic/bookings": ["orders.create"],
  "/diagnostic/packages": "owner",
    "/diagnostic/signers": "owner",
    "/diagnostic/settings": "owner",
    "/diagnostic/letterhead": "owner",
    "/diagnostic/staff": "owner",
    "/diagnostic/branches": "owner",
    "/diagnostic/import": "owner",
    "/diagnostic/hr": ["hr.manage"],
    "/diagnostic/patients": ["orders.view"],
    "/diagnostic/reports": "owner",
  };
  // Auth/perms na asha porjonto skeleton — staff jeno owner menu flash na dekhe
  const authPending = authLoading || !user;
  const permsPending = user?.role === "DIAGNOSTIC_STAFF" && perms === null;
  const visibleNav = NAV.filter((n) => {
    if (n.href === "/diagnostic/attendance" || n.href === "/diagnostic/leave" || n.href === "/diagnostic/payslips" || n.href === "/diagnostic/performance" || n.href === "/diagnostic/notices" || n.href === "/diagnostic/swaps" || n.href === "/diagnostic/my-hr") return user?.role === "DIAGNOSTIC_STAFF";
    if (user?.role !== "DIAGNOSTIC_STAFF") return true;
    const need = NEED[n.href];
    if (need === undefined) return true;
    if (need === "owner") return false;
    return !!perms && need.some((p) => perms.includes(p));
  });

  const logout = async () => {
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch {}
    document.cookie = "userRole=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    router.push("/login");
  };

  return (
    <div className="print:hidden sticky top-0 z-40 border-b border-white/60 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/diagnostic" className="flex items-center gap-2">
          <Image src="/logo.png" alt="Tshastho" width={120} height={30} className="object-contain" priority />
          <span className="hidden rounded-full bg-gradient-to-r from-blue-600 to-cyan-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-white sm:inline-block">
            Diagnostic
          </span>
        </Link>
        <div className="flex items-center gap-3">
          {!authPending && user?.role !== "DIAGNOSTIC_STAFF" && <BranchSwitcher />}
          {authPending ? (
            <span aria-hidden className="hidden h-4 w-24 animate-pulse rounded bg-slate-200 sm:block" />
          ) : (
            <span className="hidden text-sm font-semibold text-slate-600 sm:block">{user?.name}</span>
          )}
          <button onClick={logout} className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 transition hover:text-red-500">
            <LogOut size={15} />
          </button>
        </div>
      </div>
      <div className="mx-auto flex max-w-5xl gap-1.5 overflow-x-auto px-4 pb-3">
        {(authPending || permsPending) &&
          [0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} aria-hidden className="h-8 w-24 shrink-0 animate-pulse rounded-full bg-slate-200" />
          ))}
        {!authPending && !permsPending && visibleNav.map((n) => {
          const active = n.href === "/diagnostic" ? pathname === n.href : pathname.startsWith(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                active
                  ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-500/25"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <n.icon size={15} /> {n.label}{n.href === "/diagnostic/notices" && unreadNotices > 0 && (<span className="ml-1 rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">{unreadNotices}</span>)}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
