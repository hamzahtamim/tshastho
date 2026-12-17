"use client";
// Loading state for diagnostic pages. Audit found pages showing 0,
// "No dues", "No records" for 5-15s before data arrived — false
// reassurance. Rule: while loading, show skeleton, never zeros.

export function MoneyCardSkeleton() {
  return (
    <div aria-busy="true" style={{ padding: 16, borderRadius: 12, background: "#f1f5f9" }}>
      <div style={{ height: 12, width: "45%", borderRadius: 6, background: "#cbd5e1" }} />
      <div style={{ height: 26, width: "65%", borderRadius: 6, background: "#cbd5e1", marginTop: 10 }} />
    </div>
  );
}

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" style={{ display: "grid", gap: 10, padding: 16 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} style={{ height: 44, borderRadius: 10, background: "#f1f5f9" }} />
      ))}
      <p style={{ color: "#64748b", fontSize: 14 }}>তথ্য লোড হচ্ছে…</p>
    </div>
  );
}

// Usage pattern in every diagnostic page:
//   const [loading, setLoading] = useState(true);
//   useEffect(() => { load().finally(() => setLoading(false)); }, []);
//   if (loading) return <LoadingRows />;
//   // only after loading may "No dues" / 0 be shown
