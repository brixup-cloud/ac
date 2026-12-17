const STATUS_STYLES = {
  pending: 'border-amber-200 bg-amber-50 text-amber-800',
  assigned: 'border-sky-200 bg-sky-50 text-sky-700',
  confirmed: 'border-sky-200 bg-sky-50 text-sky-700',
  in_progress: 'border-orange-200 bg-orange-50 text-orange-700',
  shipped: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  completed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  delivered: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  cancelled: 'border-rose-200 bg-rose-50 text-rose-700',
};

export function StatusBadge({ status }) {
  const key = String(status || 'pending').toLowerCase();
  const label = key.replace(/_/g, ' ');
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold capitalize whitespace-nowrap ${
        STATUS_STYLES[key] || 'border-slate-200 bg-slate-100 text-slate-700'
      }`}
    >
      {label}
    </span>
  );
}
