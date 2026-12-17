import { useEffect, useMemo, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
} from 'framer-motion';
import {
  ArrowRight,
  Flame,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Wrench,
} from 'lucide-react';
import { SITE_CONFIG } from '../../config';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { Button } from '../ui/Button';

const MIN_TEMP = 16;
const MAX_TEMP = 38;
const CYCLE_SECONDS = 6;

const SNOW_PARTICLES = Array.from({ length: 16 }, (_, idx) => ({
  id: idx,
  left: `${5 + ((idx * 19) % 90)}%`,
  delay: (idx * 0.35) % 3.2,
  duration: 3.4 + (idx % 4) * 0.7,
  size: 10 + (idx % 3) * 5,
  drift: idx % 2 === 0 ? 14 : -14,
}));

function SplitAcUnit({ isCooling, reducedMotion }) {
  return (
    <div className="relative mx-auto w-full max-w-[300px] select-none sm:max-w-[340px]">
      <svg
        viewBox="0 0 360 120"
        className="w-full drop-shadow-[0_14px_24px_rgba(15,23,42,0.22)]"
        role="img"
        aria-label="Stylized Split Air Conditioner indoor unit"
      >
        <defs>
          <linearGradient id="acBody" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="72%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id="acVent" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="50%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>

        <rect
          x="10"
          y="12"
          width="340"
          height="76"
          rx="18"
          fill="url(#acBody)"
          stroke="#e2e8f0"
          strokeWidth="2"
        />
        <path d="M36 22 H324" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
        <path d="M24 58 H336" stroke="#38bdf8" strokeWidth="2" strokeOpacity="0.45" />
        <rect x="262" y="29" width="58" height="20" rx="10" fill="#0f172a" />
        <text
          x="291"
          y="43"
          textAnchor="middle"
          fill={isCooling ? '#38bdf8' : '#fb923c'}
          fontSize="11"
          fontWeight="700"
          fontFamily="Space Grotesk, sans-serif"
        >
          {isCooling ? 'COOL' : 'HEAT'}
        </text>
        <circle cx="42" cy="39" r="4" fill={isCooling ? '#22d3ee' : '#f97316'} />
        <rect x="54" y="36" width="44" height="6" rx="3" fill="#cbd5e1" />
        <rect x="28" y="66" width="304" height="16" rx="6" fill="url(#acVent)" />
        <rect x="34" y="74" width="292" height="5" rx="2.5" fill="#94a3b8" />
      </svg>

      <div className="pointer-events-none relative h-14 overflow-hidden">
        {[0, 1, 2, 3, 4].map((line) => (
          <motion.div
            key={line}
            initial={false}
            animate={
              isCooling && !reducedMotion
                ? {
                    opacity: [0, 0.85, 0],
                    y: [0, 38],
                    scaleY: [0.7, 1.15],
                  }
                : { opacity: 0, y: 0 }
            }
            transition={{
              duration: 1.35,
              repeat: isCooling && !reducedMotion ? Infinity : 0,
              delay: line * 0.22,
              ease: 'easeOut',
            }}
            style={{ left: `${14 + line * 17}%` }}
            className="absolute top-0 h-8 w-1 rounded-full bg-gradient-to-b from-cyan-200 via-sky-300/80 to-transparent"
          />
        ))}
      </div>
    </div>
  );
}

export function HeroSection() {
  const reducedMotion = useReducedMotionPref();
  const isMobile = useMediaQuery('(max-width: 767px)');

  const tempMv = useMotionValue(MAX_TEMP);
  const [displayTemp, setDisplayTemp] = useState(MAX_TEMP);
  const [phase, setPhase] = useState('cooling');
  const prevTempRef = useRef(MAX_TEMP);

  useEffect(() => {
    if (reducedMotion) {
      tempMv.set(20);
      return undefined;
    }

    tempMv.set(MAX_TEMP);
    prevTempRef.current = MAX_TEMP;

    const controls = animate(tempMv, MIN_TEMP, {
      duration: CYCLE_SECONDS,
      ease: 'easeInOut',
      repeat: Infinity,
      repeatType: 'reverse',
    });

    return () => controls.stop();
  }, [reducedMotion, tempMv]);

  useMotionValueEvent(tempMv, 'change', (latest) => {
    if (reducedMotion) return;
    const rounded = Math.round(latest);
    setDisplayTemp((prev) => (prev !== rounded ? rounded : prev));

    const diff = latest - prevTempRef.current;
    if (Math.abs(diff) > 0.008) {
      const nextPhase = diff < 0 ? 'cooling' : 'heating';
      setPhase((prev) => (prev !== nextPhase ? nextPhase : prev));
      prevTempRef.current = latest;
    }
  });

  const hotOpacity = useTransform(tempMv, [MIN_TEMP, MAX_TEMP], [0, 1]);
  const coolOpacity = useTransform(tempMv, [MIN_TEMP, MAX_TEMP], [1, 0]);
  const mercuryScaleY = useTransform(tempMv, [MIN_TEMP, MAX_TEMP], [0.24, 1]);
  const mercuryCoolOpacity = useTransform(tempMv, [MIN_TEMP, 26, MAX_TEMP], [1, 0.35, 0]);
  const frostEdgeOpacity = useTransform(tempMv, [MIN_TEMP, 24, MAX_TEMP], [0.85, 0.2, 0]);
  const sunGlowOpacity = useTransform(tempMv, [MIN_TEMP, 28, MAX_TEMP], [0.05, 0.45, 0.9]);

  const shownTemp = reducedMotion ? 20 : displayTemp;
  const isCooling = reducedMotion ? true : phase === 'cooling';

  const visibleParticles = useMemo(
    () => (isMobile ? SNOW_PARTICLES.slice(0, 6) : SNOW_PARTICLES),
    [isMobile]
  );

  return (
    <section
      aria-label="Temperature cooling showcase"
      className="relative overflow-hidden bg-sky-950 text-white"
    >
      <motion.div
        aria-hidden="true"
        style={{ opacity: coolOpacity }}
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,#082f49_0%,#0284c7_46%,#bae6fd_82%,#f8fafc_100%)] will-change-[opacity]"
      />

      <motion.div
        aria-hidden="true"
        style={{ opacity: hotOpacity }}
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,#431407_0%,#c2410c_42%,#ea580c_72%,#fb923c_100%)] will-change-[opacity]"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/35 via-slate-950/20 to-slate-950/45"
      />

      <motion.div
        aria-hidden="true"
        style={{ opacity: frostEdgeOpacity }}
        className="pointer-events-none absolute inset-0 shadow-[inset_0_0_95px_rgba(224,242,254,0.65)] ring-1 ring-inset ring-white/30"
      />

      <motion.div
        aria-hidden="true"
        style={{ opacity: sunGlowOpacity }}
        animate={!isCooling && !reducedMotion ? { scale: [1, 1.12, 1] } : { scale: 1 }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-gradient-to-br from-amber-300/60 via-orange-400/40 to-red-500/10 blur-3xl will-change-transform sm:h-96 sm:w-96"
      />

      {!isCooling && !reducedMotion && (
        <div
          aria-hidden="true"
          className="heat-shimmer pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-orange-500/25 via-amber-400/10 to-transparent blur-md"
        />
      )}

      {!reducedMotion && (
        <motion.div
          aria-hidden="true"
          animate={{ opacity: isCooling ? 1 : 0 }}
          transition={{ duration: 0.6 }}
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {visibleParticles.map((p) => (
            <motion.div
              key={p.id}
              style={{ left: p.left }}
              animate={
                isCooling
                  ? {
                      y: ['-10%', '115%'],
                      x: [0, p.drift, 0],
                      rotate: [0, 180],
                      opacity: [0, 0.85, 0.85, 0],
                    }
                  : { opacity: 0 }
              }
              transition={{
                duration: p.duration,
                repeat: isCooling ? Infinity : 0,
                delay: p.delay,
                ease: 'linear',
              }}
              className="absolute -top-6 text-sky-100/80 will-change-transform"
            >
              <Snowflake style={{ width: p.size, height: p.size }} />
            </motion.div>
          ))}
        </motion.div>
      )}

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Temperature Showcase (Top on Mobile, Left on Desktop) */}
          <div className="order-1 lg:col-span-6">
            <div className="relative mx-auto max-w-xl rounded-3xl border border-white/25 bg-slate-950/35 p-5 shadow-2xl backdrop-blur-md sm:p-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold tracking-wide text-white">
                  {isCooling ? (
                    <>
                      <Snowflake className="h-3.5 w-3.5 text-cyan-300" />
                      Active Jet Cooling
                    </>
                  ) : (
                    <>
                      <Sun className="h-3.5 w-3.5 text-amber-300" />
                      Summer Peak Heat
                    </>
                  )}
                </span>
                <span className="text-xs font-semibold text-white/80">16°C – 38°C</span>
              </div>

              <SplitAcUnit isCooling={isCooling} reducedMotion={reducedMotion} />

              <div className="mt-1 flex items-center justify-center gap-6 rounded-2xl border border-white/15 bg-slate-950/45 px-5 py-5 sm:gap-10 sm:px-8">
                <div className="text-left">
                  <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-sky-200/90 uppercase">
                    {isCooling ? (
                      <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                    ) : (
                      <Flame className="h-3.5 w-3.5 text-orange-400" />
                    )}
                    <span>{isCooling ? 'Cooling Down' : 'Ambient Rising'}</span>
                  </div>

                  <div
                    className="mt-1 flex items-baseline gap-1 font-bold tracking-tight tabular-nums"
                    style={{ fontFamily: 'var(--font-display)' }}
                    aria-live="off"
                  >
                    <span className="text-6xl leading-none text-white sm:text-7xl md:text-8xl">
                      {shownTemp}
                    </span>
                    <span className="text-3xl font-bold text-sky-200 sm:text-4xl">°C</span>
                  </div>

                  <p className="mt-2 max-w-[205px] text-xs leading-relaxed text-slate-200/90 sm:text-sm">
                    {isCooling
                      ? 'Cool Service... Better Comfort... across Sankarankovil & Tenkasi.'
                      : 'Beat 38°C heat with trusted AC, Fridge & Washer care.'}
                  </p>
                </div>

                <div
                  className="flex items-center gap-2.5 select-none"
                  aria-label={`Thermometer showing ${shownTemp} degrees Celsius`}
                >
                  <div className="hidden h-36 flex-col justify-between text-[10px] font-bold text-white/70 sm:flex">
                    <span>38°</span>
                    <span>27°</span>
                    <span>16°</span>
                  </div>

                  <div className="relative flex flex-col items-center">
                    <div className="relative h-36 w-7 overflow-hidden rounded-full border-2 border-white/60 bg-slate-900/70 p-1 shadow-inner sm:h-40 sm:w-8">
                      <motion.div
                        style={{ scaleY: mercuryScaleY }}
                        className="absolute inset-x-1 bottom-1 top-1 origin-bottom rounded-full bg-gradient-to-t from-red-600 via-orange-500 to-amber-300 will-change-transform"
                      />
                      <motion.div
                        style={{ scaleY: mercuryScaleY, opacity: mercuryCoolOpacity }}
                        className="absolute inset-x-1 bottom-1 top-1 origin-bottom rounded-full bg-gradient-to-t from-blue-600 via-sky-400 to-cyan-200 will-change-transform"
                      />
                    </div>

                    <div className="-mt-2.5 relative flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/70 bg-slate-900 shadow-lg sm:h-12 sm:w-12">
                      <div className="h-8 w-8 rounded-full bg-gradient-to-br from-orange-500 to-red-600" />
                      <motion.div
                        style={{ opacity: mercuryCoolOpacity }}
                        className="absolute h-8 w-8 rounded-full bg-gradient-to-br from-cyan-300 to-blue-600"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Headline & CTAs (Bottom on Mobile, Right on Desktop) */}
          <div className="order-2 text-center lg:col-span-6 lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-slate-950/35 px-3.5 py-1.5 text-xs font-semibold text-sky-100 backdrop-blur-sm">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {SITE_CONFIG.googleRating.toFixed(1)} Google Rating ({SITE_CONFIG.googleReviewCount}{' '}
              reviews) · {SITE_CONFIG.yearsExperience} Years Experience
            </div>

            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white drop-shadow-xs sm:text-5xl lg:text-6xl">
              Feel the Cool Again
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-slate-100/95 sm:text-lg lg:mx-0">
              <span className="font-bold text-white">{SITE_CONFIG.fullBrandName}</span> — trusted
              doorstep repair for{' '}
              <span className="font-bold text-white">ACs, Washing Machines &amp; Fridges</span>,
              plus genuine multi-brand spare parts delivered across India.
            </p>

            <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row lg:justify-start">
              <Button to="/book-service" variant="heat" size="lg" className="min-h-[48px] text-base">
                <Wrench className="h-5 w-5" />
                Book a Service
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button to="/spare-parts" variant="ice" size="lg" className="min-h-[48px] text-base">
                <ShoppingBag className="h-5 w-5" />
                Shop Spare Parts
              </Button>
            </div>

            <div className="mt-7 grid grid-cols-3 gap-3 rounded-2xl border border-white/20 bg-slate-950/30 p-3.5 text-left backdrop-blur-sm sm:gap-4 sm:p-4">
              <div>
                <p className="text-lg font-extrabold text-white sm:text-xl">
                  {SITE_CONFIG.yearsExperience} Yrs
                </p>
                <p className="text-[11px] font-medium text-sky-100/85 sm:text-xs">
                  Field Experience
                </p>
              </div>
              <div className="border-x border-white/15 px-3">
                <p className="text-lg font-extrabold text-white sm:text-xl">
                  {SITE_CONFIG.googleRating.toFixed(1)} ★ ({SITE_CONFIG.googleReviewCount})
                </p>
                <p className="text-[11px] font-medium text-sky-100/85 sm:text-xs">
                  Google Reviews
                </p>
              </div>
              <div>
                <p className="text-lg font-extrabold text-white sm:text-xl">8 AM–9 PM</p>
                <p className="text-[11px] font-medium text-sky-100/85 sm:text-xs">
                  Open All 7 Days
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
