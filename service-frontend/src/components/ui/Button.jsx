import { Link } from 'react-router-dom';

const VARIANTS = {
  primary:
    'bg-sky-600 text-white hover:bg-sky-700 active:bg-sky-800 shadow-sm shadow-sky-600/20 border border-transparent',
  heat:
    'bg-gradient-to-r from-orange-500 to-red-500 text-white hover:from-orange-600 hover:to-red-600 shadow-md shadow-orange-500/25 border border-transparent',
  ice:
    'bg-white text-sky-900 hover:bg-sky-50 border border-sky-200/80 shadow-sm',
  dark:
    'bg-slate-900 text-white hover:bg-slate-800 border border-slate-800 shadow-sm',
  outline:
    'bg-transparent text-slate-800 border border-slate-300 hover:border-sky-500 hover:text-sky-700 hover:bg-sky-50/50',
  ghost:
    'bg-transparent text-slate-700 hover:bg-slate-100 border border-transparent',
};

const SIZES = {
  sm: 'min-h-[40px] px-3.5 py-2 text-sm',
  md: 'min-h-[44px] px-5 py-2.5 text-sm sm:text-base',
  lg: 'min-h-[48px] px-6 py-3 text-base',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  to,
  href,
  className = '',
  type = 'button',
  ...props
}) {
  const isDisabled = Boolean(props.disabled);
  const classes = `inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 ${
    isDisabled
      ? 'opacity-50 cursor-not-allowed'
      : 'cursor-pointer active:scale-[0.98]'
  } ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`;

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    );
  }

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}
