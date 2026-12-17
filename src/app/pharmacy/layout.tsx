import { BranchProvider } from "@/context/BranchContext";

export default function PharmacyLayout({ children }: { children: React.ReactNode }) {
  return (
    <BranchProvider>
      {/* Pharmacy UI sits above the Tee mascot overlay so sidebar links stay clickable */}
      <div className="relative z-[9990]">{children}</div>
      {/* Keep Tee's speech bubble compact on pharmacy pages so it does not cover cards/sidebar */}
      <style>{`.tee-bubble{max-width:138px !important;font-size:12px !important;padding:7px 10px !important;opacity:.96;pointer-events:none !important}@media(max-width:640px){.tee-bubble{max-width:112px !important;font-size:11px !important}}`}</style>
    </BranchProvider>
  );
}
