"use client";
import PharmacyNav from "@/components/pharmacy/PharmacyNav";
const card: React.CSSProperties = { display:"block", padding:20, borderRadius:16, background:"#fff", border:"1px solid #e2e8f0", fontWeight:700, color:"#0f172a", textDecoration:"none" };
export default function PharmacyHrHub() {
  return (
    <main style={{ padding:24, maxWidth:1100, margin:"0 auto" }}>
      <h1 style={{ fontSize:28, fontWeight:900 }}>Pharmacy HR</h1>
      <p style={{ color:"#64748b" }}>Staff, payroll, attendance, roster, appraisal, recruitment — diagnostic HR er moto premium.</p>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:12, marginTop:20 }}>
        <a href="/pharmacy/staff" style={card}>Staff</a>
        <a href="/pharmacy/payroll" style={card}>Payroll</a>
        <a href="/pharmacy/attendance" style={card}>Attendance</a>
        <a href="/pharmacy/hr/roster" style={card}>Roster / Shift</a>
        <a href="/pharmacy/hr/leave" style={card}>Leave</a>
        <a href="/pharmacy/hr/appraisal" style={card}>Appraisal</a>
        <a href="/pharmacy/hr/recruitment" style={card}>Recruitment</a>
        <a href="/pharmacy/hr/biometric" style={card}>Biometric</a>
        <a href="/pharmacy/hr/gratuity" style={card}>Gratuity</a>
        <a href="/pharmacy/hr/onboarding" style={card}>Onboarding</a>
        <a href="/pharmacy/hr/notices" style={card}>Notices</a>
        <a href="/pharmacy/hr/assets" style={card}>Assets</a>
        <a href="/pharmacy/hr/training" style={card}>Training</a>
        <a href="/pharmacy/hr/policy" style={card}>Policy</a>
        <a href="/pharmacy/hr/performance" style={card}>Performance</a>
      </div>
    </main>
  );
}
