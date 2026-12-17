import { BranchProvider } from "@/context/BranchContext";

export default function PharmacyLayout({ children }: { children: React.ReactNode }) {
  return (
    <BranchProvider>
      {/* Pharmacy UI sits above the Tee mascot overlay so sidebar links stay clickable */}
      <div className="relative z-[100]">{children}</div>
    </BranchProvider>
  );
}
