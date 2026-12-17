export function Loader({ label = 'Loading...', size = 'md' }) {
  const dims = size === 'sm' ? 'h-5 w-5 border-2' : 'h-8 w-8 border-3';
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-8" role="status" aria-live="polite">
      <div
        className={`${dims} animate-spin rounded-full border-sky-200 border-t-sky-600`}
      />
      {label && <span className="text-sm font-medium text-slate-600">{label}</span>}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5">
      <div className="h-36 rounded-xl bg-slate-200/80" />
      <div className="mt-4 h-4 w-1/3 rounded bg-slate-200" />
      <div className="mt-2 h-5 w-4/5 rounded bg-slate-200" />
      <div className="mt-4 flex items-center justify-between">
        <div className="h-6 w-20 rounded bg-slate-200" />
        <div className="h-10 w-24 rounded-xl bg-slate-200" />
      </div>
    </div>
  );
}
