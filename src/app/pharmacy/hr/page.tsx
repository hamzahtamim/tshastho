"use client";
import Link from "next/link";
const card: React.CSSProperties = { display:"block", padding:20, borderRadius:16, background:"#fff", border:"1px solid #e2e8f0", fontWeight:700, color:"#0f172a", textDecoration:"none" };
export default function PharmacyHrHub() {
  return (
    <main style={{ padding:24, maxWidth:1100, margin:"0 auto" }}>
      <h1 style={{ fontSize:28, fontWeight:900 }}>Pharmacy HR</h1>
      <p style={{ color:"#64748b" }}>Staff, payroll, attendance, roster, appraisal, recruitment — diagnostic HR er moto premium.</p>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:12, marginTop:20 }}>
        <Link href="/pharmacy/staff" style={card}>Staff</Link>
        <Link href="/pharmacy/payroll" style={card}>Payroll</Link>
        <Link href="/pharmacy/attendance" style={card}>Attendance</Link>
        <Link href="/pharmacy/hr/roster" style={card}>Roster / Shift</Link>
        <Link href="/pharmacy/hr/leave" style={card}>Leave</Link>
        <Link href="/pharmacy/hr/appraisal" style={card}>Appraisal</Link>
        <Link href="/pharmacy/hr/recruitment" style={card}>Recruitment</Link>
        <Link href="/pharmacy/hr/biometric" style={card}>Biometric</Link>
        <Link href="/pharmacy/hr/gratuity" style={card}>Gratuity</Link>
        <Link href="/pharmacy/hr/onboarding" style={card}>Onboarding</Link>
        <Link href="/pharmacy/hr/notices" style={card}>Notices</Link>
        <Link href="/pharmacy/hr/assets" style={card}>Assets</Link>
        <Link href="/pharmacy/hr/training" style={card}>Training</Link>
        <Link href="/pharmacy/hr/policy" style={card}>Policy</Link>
        <Link href="/pharmacy/hr/performance" style={card}>Performance</Link>
      </div>
    </main>
  );
}
