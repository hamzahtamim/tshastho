"use client";
import { useEffect, useState } from "react";
import {
  LayoutDashboard, ClipboardPlus, Receipt, FlaskConical, Stethoscope, Wallet, Banknote, TestTube, CalendarCheck, Package,
  BadgeCheck, Palette, Users, Fingerprint, CalendarOff, Bell, FileText, Zap, HandCoins, ScanSearch, Building2, UserRoundCog,
  Hash, Cpu, Link2, FileSpreadsheet, Landmark, Boxes, CreditCard, ClipboardList, User, ListOrdered, FileBarChart, Settings2, LifeBuoy,
} from "lucide-react";

export type NavItem = { href: string; icon: any; label: string };
export type NavGroup = { title: string; items: NavItem[] };

// Tomar DiagnosticNav er sathe hubohu milano list (route + label + permission).
export const GROUPS: NavGroup[] = [
  { title: "Main", items: [
    { href: "/diagnostic", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/diagnostic/reception", icon: ClipboardPlus, label: "Reception" },
    { href: "/diagnostic/orders", icon: Receipt, label: "Orders" },
    { href: "/diagnostic/lab", icon: FlaskConical, label: "Lab" },
  ] },
  { title: "Partners & Billing", items: [
    { href: "/diagnostic/referrers", icon: Stethoscope, label: "Doctors & Agents" },
    { href: "/diagnostic/commission", icon: Wallet, label: "Commission" },
    { href: "/diagnostic/commission/orders", icon: ListOrdered, label: "Order Commission" },
    { href: "/diagnostic/commission/pay", icon: HandCoins, label: "Order Pay" },
    { href: "/diagnostic/snippets", icon: Zap, label: "Snippets (F3)" },
    { href: "/diagnostic/dues", icon: ClipboardList, label: "Baki / Due" },
    { href: "/diagnostic/qc", icon: ScanSearch, label: "Lab QC" },
    { href: "/diagnostic/corporate", icon: Building2, label: "Corporate Billing" },
    { href: "/diagnostic/doctors", icon: UserRoundCog, label: "Chamber Doctors" },
    { href: "/diagnostic/serial", icon: Hash, label: "Doctor Serial" },
    { href: "/diagnostic/doctor-rent", icon: Landmark, label: "Doctor Rent" },
    { href: "/diagnostic/analyzers", icon: Cpu, label: "Analyzers" },
    { href: "/diagnostic/referrer-portal", icon: Link2, label: "Referrer Portal" },
    { href: "/diagnostic/report-templates", icon: FileSpreadsheet, label: "Report Templates" },
  ] },
  { title: "Finance", items: [
    { href: "/diagnostic/accounts", icon: Banknote, label: "Accounts" },
    { href: "/diagnostic/finance", icon: Banknote, label: "Finance" },
  ] },
  { title: "Catalog", items: [
    { href: "/diagnostic/tests", icon: TestTube, label: "Tests" },
    { href: "/diagnostic/bookings", icon: CalendarCheck, label: "Bookings" },
    { href: "/diagnostic/packages", icon: Package, label: "Packages" },
    { href: "/diagnostic/signers", icon: BadgeCheck, label: "Signatories" },
    { href: "/diagnostic/settings", icon: Palette, label: "Branding" },
    { href: "/diagnostic/letterhead", icon: Palette, label: "Letterhead" },
  ] },
  { title: "Team", items: [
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
    { href: "/diagnostic/my-hr", icon: User, label: "My HR" },
  ] },
  { title: "More", items: [
    { href: "/diagnostic/inventory", icon: Boxes, label: "Inventory" },
    { href: "/diagnostic/online-payments", icon: BadgeCheck, label: "Online Pay" },
    { href: "/diagnostic/payment-setup", icon: CreditCard, label: "Payment Setup" },
    { href: "/diagnostic/patients", icon: Users, label: "Patients" },
    { href: "/diagnostic/reports", icon: FileBarChart, label: "Reports" },
    { href: "/diagnostic/account-settings", icon: Settings2, label: "Settings" },
    { href: "/diagnostic/help", icon: LifeBuoy, label: "Help & Support" },
  ] },
];

const STAFF_ONLY = ["/diagnostic/attendance", "/diagnostic/leave", "/diagnostic/payslips", "/diagnostic/performance", "/diagnostic/notices", "/diagnostic/swaps", "/diagnostic/my-hr"];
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
  "/diagnostic/patients": ["orders.view"],
  "/diagnostic/reports": "owner",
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
};

/** Same visibility rules as the top navigation (owner sees all, staff only what the role allows). */
export function useVisibleNav(role?: string | null): NavGroup[] {
  const [perms, setPerms] = useState<string[] | null>(null);
  useEffect(() => {
    if (role !== "DIAGNOSTIC_STAFF") return;
    fetch("/api/diagnostic/staff/me", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => { if (d.success) setPerms(d.perms); })
      .catch(() => {});
  }, [role]);
  const ok = (i: NavItem) => {
    const staff = role === "DIAGNOSTIC_STAFF";
    if (STAFF_ONLY.includes(i.href)) return staff;
    if (!staff) return true;
    const need = NEED[i.href];
    if (need === undefined) return true;
    if (need === "owner") return false;
    return !!perms && need.some((p) => perms.includes(p));
  };
  return GROUPS.map((g) => ({ title: g.title, items: g.items.filter(ok) })).filter((g) => g.items.length);
}
