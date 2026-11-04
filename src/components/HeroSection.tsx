import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronDown, Download } from 'lucide-react';
import { usePriceData, storeChoicePremium, withTies, TRIPS_PER_YEAR } from '../hooks/usePriceData';
import {
  INK,
  INK_MUTED,
  CHEAPER,
  CHEAPER_BG,
  SERIF,
  SANS,
  MONO,
} from '../theme/tokens';

/** Tracks the OS "reduce motion" setting so we can skip the count-up + entrances. */
function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (): void => setReduced(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return reduced;
}

function useCountUp(target: number, duration: number, start: boolean): number {
  const [count, setCount] = useState(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!start) return;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / (duration * 1000), 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration, start]);

  return count;
}

/** One basket-cost bar, the same look as the Store Choice Premium card. */
function HeroBar({
  label,
  cost,
  axisMax,
  color,
  animate,
  delay,
}: {
  label: string;
  cost: number;
  axisMax: number;
  color: string;
  animate: boolean;
  delay: number;
}): React.JSX.Element {
  const widthPct = axisMax > 0 ? (cost / axisMax) * 100 : 0;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <span style={{ fontFamily: SANS, fontSize: '14px', fontWeight: 600, color: '#111827' }}>
          {label}
        </span>
        <span
          className="tabular-nums"
          style={{ fontFamily: MONO, fontSize: '14px', fontWeight: 600, color }}
        >
          ${cost.toFixed(2)}
        </span>
      </div>
      <div style={{ height: '20px', backgroundColor: '#EEF2F7', width: '100%' }}>
        <motion.div
          initial={{ width: animate ? 0 : `${widthPct}%` }}
          animate={{ width: `${widthPct}%` }}
          transition={{ duration: 0.9, delay, ease: 'easeOut' }}
          style={{ height: '100%', backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export default function HeroSection(): React.JSX.Element {
  const { stores, storeCount } = usePriceData('All');
  const { annual, perTrip, cheapest, priciest, cheapestTies, priciestTies } =
    storeChoicePremium(stores);
  const reduced = usePrefersReducedMotion();
  const animated = useCountUp(annual, 1.5, !reduced);
  const count = reduced ? annual : animated;
  const navigate = useNavigate();

  const rise = (delay: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 20 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6, delay },
        };

  return (
    <section
      className="min-h-screen flex flex-col justify-center pt-14 pb-24 relative"
    >
      <div className="max-w-5xl mx-auto px-6 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-10 lg:gap-14 lg:items-center">
          {/* Left: kicker + headline + CTAs */}
          <div className="flex flex-col gap-6">
            <motion.p
              {...rise(0)}
              className="text-xs uppercase"
              style={{
                fontFamily: SANS,
                fontWeight: 600,
                letterSpacing: '0.14em',
                color: INK_MUTED,
              }}
            >
              Metro Vancouver grocery affordability tracker
            </motion.p>

            <motion.h1
              {...rise(0.12)}
              className="text-4xl sm:text-5xl lg:text-[56px]"
              style={{
                fontFamily: SERIF,
                fontWeight: 600,
                color: INK,
                lineHeight: 1.05,
                letterSpacing: '-0.02em',
              }}
            >
              Who pays more for groceries in Metro Vancouver?
            </motion.h1>

            <motion.p
              {...rise(0.24)}
              className="text-lg"
              style={{ fontFamily: SANS, color: INK_MUTED, maxWidth: '460px', lineHeight: 1.6 }}
            >
              The same basket of food, priced at{' '}
              {storeCount > 0 ? `${storeCount} stores` : 'stores'} across the region, and
              the gap between the cheapest and the rest.
            </motion.p>

            <motion.div {...rise(0.36)} className="flex flex-col sm:flex-row gap-3 pt-1">
              {/* Soft tinted chips, the same treatment as the forecast badges:
                  primary is filled, secondary is outlined in the same green. */}
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 font-semibold transition-colors hover:brightness-95"
                style={{
                  backgroundColor: CHEAPER_BG,
                  color: CHEAPER,
                  border: `1px solid ${CHEAPER_BG}`,
                  fontFamily: SANS,
                  borderRadius: '0px',
                }}
              >
                Explore the data
                <ArrowRight size={18} aria-hidden />
              </button>
              <a
                href={`${import.meta.env.BASE_URL}data/sentinel_prices_master.csv`}
                download
                className="inline-flex items-center justify-center gap-2 px-6 py-3 font-semibold transition-colors hover:bg-[#E6EEE7]"
                style={{
                  border: `1px solid ${CHEAPER}`,
                  color: CHEAPER,
                  fontFamily: SANS,
                  borderRadius: '0px',
                  textDecoration: 'none',
                }}
              >
                <Download size={18} aria-hidden />
                Download dataset
              </a>
            </motion.div>
          </div>

          {/* Right: the headline stat, styled like the Store Choice Premium card
              below: the two stores as bars, then a pink panel with the gap. */}
          <motion.figure
            {...rise(0.24)}
            className="flex flex-col gap-6"
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              padding: '32px',
              margin: 0,
            }}
          >
            <figcaption
              className="uppercase"
              style={{
                fontFamily: SANS,
                fontWeight: 700,
                fontSize: '11px',
                letterSpacing: '0.08em',
                color: '#6B7280',
              }}
            >
              The store-choice premium
            </figcaption>

            {cheapest && priciest && (
              <div className="flex flex-col gap-5">
                <HeroBar
                  label={`${withTies(cheapest.name, cheapestTies)} (${cheapest.city})`}
                  cost={cheapest.basketCost}
                  axisMax={priciest.basketCost}
                  color="#16A34A"
                  animate={!reduced}
                  delay={0.4}
                />
                <HeroBar
                  label={`${withTies(priciest.name, priciestTies)} (${priciest.city})`}
                  cost={priciest.basketCost}
                  axisMax={priciest.basketCost}
                  color="#DC2626"
                  animate={!reduced}
                  delay={0.6}
                />
              </div>
            )}

            {/* The gap, made explicit: the yearly figure leads, per trip beside it. */}
            <div
              className="flex flex-wrap items-center justify-between gap-4 p-5"
              style={{ backgroundColor: '#FEF2F2', borderLeft: '3px solid #DC2626' }}
            >
              <div className="flex flex-col">
                <span style={{ fontFamily: SANS, fontSize: '13px', color: '#6B7280' }}>
                  You pay this much more a year for the same basket
                </span>
                <span
                  className="tabular-nums"
                  style={{
                    fontFamily: MONO,
                    fontSize: 'clamp(34px, 5vw, 44px)',
                    fontWeight: 700,
                    color: '#DC2626',
                    lineHeight: 1.1,
                  }}
                >
                  +${Math.round(count).toLocaleString()}
                </span>
              </div>
              {perTrip > 0 && (
                <span
                  className="text-center px-3 py-2 shrink-0"
                  style={{
                    fontFamily: MONO,
                    fontSize: '14px',
                    fontWeight: 700,
                    color: '#FFFFFF',
                    backgroundColor: '#DC2626',
                  }}
                >
                  ${perTrip.toFixed(2)}
                  <br />
                  per trip
                </span>
              )}
            </div>

            <p className="tabular-nums" style={{ fontFamily: MONO, fontSize: '12px', color: '#6B7280' }}>
              {TRIPS_PER_YEAR} trips a year, one every two weeks
            </p>
          </motion.figure>
        </div>
      </div>

      {reduced ? (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2">
          <ChevronDown size={28} style={{ color: INK_MUTED }} />
        </div>
      ) : (
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <ChevronDown size={28} style={{ color: INK_MUTED }} />
        </motion.div>
      )}
    </section>
  );
}
