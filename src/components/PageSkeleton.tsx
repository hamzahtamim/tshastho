// Language-neutral loading skeleton: no English flash, no false empty/zero
// state while a page compiles or fetches. aria-busy for screen readers.
export default function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="mx-auto w-full max-w-6xl px-4 py-10">
      <div className="h-9 w-2/3 max-w-md animate-pulse rounded-xl bg-slate-200" />
      <div className="mt-3 h-4 w-1/2 max-w-sm animate-pulse rounded bg-slate-200" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="h-10 w-10 animate-pulse rounded-full bg-slate-200" />
            <div className="mt-4 h-4 w-3/4 animate-pulse rounded bg-slate-200" />
            <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-slate-100" />
            <div className="mt-5 h-9 w-full animate-pulse rounded-xl bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
