export function Section({
  id,
  eyebrow,
  title,
  subtitle,
  dark = false,
  className = '',
  headerRight,
  children,
}) {
  return (
    <section
      id={id}
      className={`py-14 sm:py-20 ${
        dark ? 'bg-slate-950 text-white' : 'bg-transparent text-slate-900'
      } ${className}`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {(eyebrow || title || subtitle) && (
          <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              {eyebrow && (
                <p
                  className={`mb-2 text-xs font-bold tracking-widest uppercase ${
                    dark ? 'text-sky-400' : 'text-sky-600'
                  }`}
                >
                  {eyebrow}
                </p>
              )}
              {title && (
                <h2
                  className={`text-2xl font-extrabold tracking-tight sm:text-4xl ${
                    dark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {title}
                </h2>
              )}
              {subtitle && (
                <p
                  className={`mt-3 text-base leading-relaxed sm:text-lg ${
                    dark ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {subtitle}
                </p>
              )}
            </div>
            {headerRight && <div className="shrink-0">{headerRight}</div>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
