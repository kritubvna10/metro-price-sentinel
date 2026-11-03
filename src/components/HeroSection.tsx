import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { usePriceData, storeChoicePremium, TRIPS_PER_YEAR } from '../hooks/usePriceData';
import { PAPER, SHEET, INK, INK_MUTED, RULE, SERIF, SANS, MONO } from '../theme/tokens';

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

export default function HeroSection(): React.JSX.Element {
  const { stores, storeCount } = usePriceData('All');
  const { annual } = storeChoicePremium(stores);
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
      className="min-h-screen flex flex-col justify-center pt-14 relative"
      style={{ backgroundColor: PAPER }}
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
              <button
                onClick={() => navigate('/dashboard')}
                className="px-6 py-3 font-semibold transition-opacity hover:opacity-90"
                style={{ backgroundColor: INK, color: PAPER, fontFamily: SANS, borderRadius: '0px' }}
              >
                Explore the data
              </button>
              <a
                href={`${import.meta.env.BASE_URL}data/sentinel_prices_master.csv`}
                download
                className="px-6 py-3 font-semibold text-center transition-colors"
                style={{
                  border: `1px solid ${INK}`,
                  color: INK,
                  fontFamily: SANS,
                  borderRadius: '0px',
                  textDecoration: 'none',
                }}
              >
                Download dataset
              </a>
            </motion.div>
          </div>

          {/* Right: the headline stat, as a ruled front-page stat box. */}
          <motion.figure
            {...rise(0.24)}
            style={{
              backgroundColor: SHEET,
              border: `1px solid ${RULE}`,
              borderTop: `3px solid ${INK}`,
              padding: '28px',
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
                color: INK_MUTED,
              }}
            >
              The store-choice premium
            </figcaption>
            <div
              className="tabular-nums"
              style={{
                fontFamily: MONO,
                fontWeight: 500,
                fontSize: 'clamp(52px, 8vw, 76px)',
                color: INK,
                lineHeight: 1.05,
                marginTop: '10px',
              }}
            >
              ${count.toLocaleString()}
            </div>
            <p
              style={{
                fontFamily: SANS,
                fontSize: '15px',
                color: INK_MUTED,
                lineHeight: 1.55,
                marginTop: '8px',
              }}
            >
              a year ({TRIPS_PER_YEAR} trips), paid by a household that shops at the
              priciest store instead of the cheapest, for the very same basket.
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
