import DoctorGate from "@/components/doctor/DoctorGate";
import DoctorNav from "@/components/doctor/DoctorNav";

// /doctor/* — gate-er bhetore nav shoho panel.
// Age DoctorNav kono page-ei mount kora chhilo na, tai dashboard theke
// profile / chamber / schedule / settings-e jawar kono rasta chhilo na.
// Ekhon prottek doctor page-e nav thakbe (gate pass korlei).
export default function DoctorLayout({ children }: { children: React.ReactNode }) {
  return (
    <DoctorGate>
      <DoctorNav />
      {children}
    </DoctorGate>
  );
}
