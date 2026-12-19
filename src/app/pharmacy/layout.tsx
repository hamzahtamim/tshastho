"use client";
import { BranchProvider } from "@/context/BranchContext";
import PharmacyNav from "@/components/pharmacy/PharmacyNav";
import { usePathname } from "next/navigation";

// Pages that do not render PharmacyNav themselves — layout adds header/sidebar drawer.
const NAV_PAGES = ["/pharmacy/barcodes","/pharmacy/sms","/pharmacy/tax-config","/pharmacy/refill-reminders","/pharmacy/narcotic-register","/pharmacy/attendance","/pharmacy/hr","/pharmacy/suppliers","/pharmacy/pos","/pharmacy/orders","/pharmacy/staff","/pharmacy/delivery-payouts","/pharmacy/returns"];
export default function PharmacyLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const showNav = NAV_PAGES.some((p) => pathname === p || pathname.startsWith(p + "/"));
  return (
    <BranchProvider>
      {/* z-index ekhane dile vitore modal (z-[10050]) Tee (9999) er niche atke jay — tai relative only */}
      <div className="relative">
        {showNav && <PharmacyNav pendingOrders={0} />}
        {children}
      </div>
      <style>{`.tee-bubble{max-width:138px !important;font-size:12px !important;padding:7px 10px !important;opacity:.96;pointer-events:none !important}@media(max-width:640px){.tee-bubble{max-width:112px !important;font-size:11px !important}}`}</style>
    </BranchProvider>
  );
}
