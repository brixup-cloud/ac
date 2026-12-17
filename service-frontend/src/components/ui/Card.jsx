export function Card({ children, className = '', dark = false, interactive = false, ...props }) {
  const base = dark
    ? 'bg-slate-900/90 border border-slate-800 text-white'
    : 'bg-white border border-slate-200/80 text-slate-900';

  const hover = interactive
    ? 'transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-sky-900/5 hover:border-sky-300/70'
    : 'shadow-sm';

  return (
    <div className={`rounded-2xl ${base} ${hover} ${className}`} {...props}>
      {children}
    </div>
  );
}
