import { Cpu, Droplets, Fan, Snowflake, Sparkles } from 'lucide-react';

const CATEGORY_VISUALS = {
  ac: {
    bg: 'from-sky-50 via-cyan-50 to-blue-100',
    iconBg: 'bg-sky-600 text-white',
    Icon: Fan,
    label: 'AC OEM Component',
  },
  'washing-machine': {
    bg: 'from-cyan-50 via-teal-50 to-sky-100',
    iconBg: 'bg-cyan-600 text-white',
    Icon: Droplets,
    label: 'Washer Spare Part',
  },
  fridge: {
    bg: 'from-indigo-50 via-sky-50 to-blue-100',
    iconBg: 'bg-indigo-600 text-white',
    Icon: Snowflake,
    label: 'Cooling Part',
  },
  accessories: {
    bg: 'from-orange-50 via-amber-50 to-sky-50',
    iconBg: 'bg-orange-500 text-white',
    Icon: Sparkles,
    label: 'Care & Protection',
  },
};

export function PartVisual({ category = 'ac', sku }) {
  const cfg = CATEGORY_VISUALS[category] || {
    bg: 'from-slate-100 to-sky-100',
    iconBg: 'bg-slate-800 text-white',
    Icon: Cpu,
    label: 'Genuine Spare',
  };
  const IconComponent = cfg.Icon;

  return (
    <div
      className={`relative flex h-36 w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br ${cfg.bg}`}
    >
      <div className="absolute -right-6 -bottom-6 h-24 w-24 rounded-full bg-white/50 blur-xl" />
      <div className="relative flex flex-col items-center gap-2">
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-md ${cfg.iconBg}`}>
          <IconComponent className="h-6 w-6" />
        </div>
        <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 backdrop-blur-xs">
          {sku || cfg.label}
        </span>
      </div>
    </div>
  );
}
