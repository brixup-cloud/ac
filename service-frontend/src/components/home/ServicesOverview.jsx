import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Refrigerator, WashingMachine, Wind } from 'lucide-react';
import { APPLIANCE_CARDS } from '../../data/services';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { Section } from '../ui/Section';

const ICONS = {
  ac: Wind,
  'washing-machine': WashingMachine,
  fridge: Refrigerator,
};

const CARD_ACCENTS = {
  ac: 'from-sky-500 to-blue-600 shadow-sky-500/20',
  'washing-machine': 'from-cyan-500 to-teal-600 shadow-cyan-500/20',
  fridge: 'from-indigo-500 to-sky-600 shadow-indigo-500/20',
};

export function ServicesOverview() {
  const reducedMotion = useReducedMotionPref();

  return (
    <Section
      id="our-services"
      eyebrow="Doorstep Appliance Repair"
      title="Select Your Appliance to Book Service"
      subtitle="Pick AC, Washing Machine, or Fridge below to jump directly into our 1-minute booking form."
    >
      <div className="grid gap-6 md:grid-cols-3">
        {APPLIANCE_CARDS.map((item, idx) => {
          const Icon = ICONS[item.id] || Wind;
          const accent = CARD_ACCENTS[item.id] || CARD_ACCENTS.ac;

          return (
            <motion.article
              key={item.id}
              initial={reducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: reducedMotion ? 0 : idx * 0.08 }}
              whileHover={reducedMotion ? undefined : { y: -6 }}
              whileTap={reducedMotion ? undefined : { scale: 0.99 }}
              className="group flex flex-col rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-shadow hover:border-sky-300 hover:shadow-xl hover:shadow-sky-900/5"
            >
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${accent}`}
              >
                <Icon className="h-7 w-7" />
              </div>

              <h2 className="mt-5 text-xl font-extrabold text-slate-900">{item.fullName}</h2>
              <p className="mt-1 text-xs font-semibold tracking-wide text-sky-600 uppercase">
                {item.tagline}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.description}</p>

              <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                {item.highlights.map((hl) => (
                  <li key={hl} className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-6">
                <Link
                  to={`/book-service?appliance=${item.id}`}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition group-hover:bg-sky-600"
                >
                  Book {item.label} Service
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.article>
          );
        })}
      </div>
    </Section>
  );
}
