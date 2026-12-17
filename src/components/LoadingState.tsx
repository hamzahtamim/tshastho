// Loading fix: never show ৳0 / "No dues" / "No active tests" while loading.
export default function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div style={{ padding: 24, display: "grid", gap: 12 }} aria-busy="true">
      <div style={{ fontWeight: 600 }}>{label}</div>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ height: 18, borderRadius: 8, background: "rgba(0,0,0,.08)" }} />
      ))}
    </div>
  );
}
// Usage: if (loading) return <LoadingState />;  // before any zero/empty state
