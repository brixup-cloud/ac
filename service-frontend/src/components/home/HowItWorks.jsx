import { ClipboardList, ShieldCheck, Wrench } from 'lucide-react';
import { motion } from 'framer-motion';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { Section } from '../ui/Section';

const STEPS = [
  {
    step: '01',
    title: 'Submit Simple Booking',
    description:
      'Choose AC, Washing Machine, or Fridge, pick your brand & issue, and enter your address — no login needed.',
    Icon: ClipboardList,
  },
  {
    step: '02',
    title: 'Inspection & Upfront Quote',
    description:
      'Our technician calls to confirm your slot, inspects the appliance at your doorstep, and shares a clear quote.',
    Icon: Wrench,
  },
  {
    step: '03',
    title: 'Clean Repair & Verification',
    description:
      'Faulty parts are replaced with genuine spares and cooling/operation is tested cleanly before completion.',
    Icon: ShieldCheck,
  },
];

export function HowItWorks() {
  const reducedMotion = useReducedMotionPref();

  return (
    <Section
      id="how-it-works"
      eyebrow="3 Easy Steps"
      title="How It Works"
      subtitle="Simple doorstep service without complicated sign-ups."
    >
      <div className="grid gap-6 md:grid-cols-3">
        {STEPS.map((item, idx) => {
          const Icon = item.Icon;
          return (
            <motion.div
              key={item.step}
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.35, delay: reducedMotion ? 0 : idx * 0.08 }}
              className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <Icon className="h-6 w-6" />
                </div>
                <span className="text-2xl font-extrabold text-slate-200">{item.step}</span>
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
            </motion.div>
          );
        })}
      </div>
    </Section>
  );
}
