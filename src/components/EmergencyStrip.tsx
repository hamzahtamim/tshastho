"use client";
// Emergency strip for home + ambulance pages. Audit: ambulance page
// had no 999 number. Put this at the top of home and /ambulance.
export default function EmergencyStrip() {
  return (
    <div style={{
      display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between",
      background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 12,
      padding: "10px 14px", margin: "12px auto", maxWidth: 1100,
    }}>
      <p style={{ margin: 0, color: "#991b1b", fontWeight: 600 }}>
        জরুরি অবস্থা? বুক ব্যথা, শ্বাসকষ্ট বা অজ্ঞান হলে দেরি করবেন না।
      </p>
      <a href="tel:999" style={{
        background: "#dc2626", color: "#fff", fontWeight: 700, textDecoration: "none",
        padding: "8px 16px", borderRadius: 999, whiteSpace: "nowrap",
      }}>এখনই 999 কল করুন</a>
    </div>
  );
}
