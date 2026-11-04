import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronDown, Download } from 'lucide-react';
import { usePriceData, storeChoicePremium, withTies, TRIPS_PER_YEAR } from '../hooks/usePriceData';
import {
  INK,
  INK_MUTED,
  RULE,
  CHEAPER,
  CHEAPER_BG,
  PRICIER,
  PRICIER_BG,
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
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-10 lg:items-center">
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
                  a soft green chip with red text for both buttons. */}
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 font-semibold transition-colors hover:brightness-95"
                style={{
                  backgroundColor: CHEAPER_BG,
                  // Red text (the site's pricier red) on the soft green chip.
                  color: PRICIER,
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
                className="inline-flex items-center justify-center gap-2 px-6 py-3 font-semibold transition-colors hover:brightness-95"
                style={{
                  // Same soft green chip and red text as Explore the data.
                  backgroundColor: CHEAPER_BG,
                  border: `1px solid ${CHEAPER_BG}`,
                  color: PRICIER,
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

          {/* Right: the headline stat in a plain white rectangle, the same card
              as the Store Choice Premium section. The big number leads; the two
              stores and the arithmetic below show where it comes from. Figures
              sit on soft tinted chips like the forecast badges: red tint for the
              premium and the priciest store, green for the cheapest. */}
          <motion.figure
            {...rise(0.24)}
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              padding: '18px 28px 16px',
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

            <div className="flex flex-wrap items-baseline gap-x-3" style={{ marginTop: '8px' }}>
              <span
                className="tabular-nums"
                style={{
                  fontFamily: MONO,
                  fontWeight: 500,
                  fontSize: 'clamp(42px, 6vw, 56px)',
                  color: PRICIER,
                  backgroundColor: PRICIER_BG,
                  padding: '4px 12px',
                  lineHeight: 1,
                  letterSpacing: '-0.02em',
                }}
              >
                ${Math.round(count).toLocaleString()}
              </span>
              <span style={{ fontFamily: SANS, fontSize: '15px', color: INK_MUTED }}>
                per year
              </span>
            </div>

            <p
              style={{
                fontFamily: SANS,
                fontSize: '15px',
                color: INK,
                lineHeight: 1.5,
                marginTop: '8px',
                maxWidth: '34ch',
              }}
            >
              Extra a household pays for the same basket at the priciest store instead
              of the cheapest.
            </p>

            {cheapest && priciest && (
              <dl
                style={{
                  marginTop: '12px',
                  borderTop: `1px solid ${RULE}`,
                }}
              >
                {[
                  {
                    role: 'Priciest',
                    name: withTies(priciest.name, priciestTies),
                    cost: priciest.basketCost,
                    color: PRICIER,
                    tint: PRICIER_BG,
                  },
                  {
                    role: 'Cheapest',
                    name: withTies(cheapest.name, cheapestTies),
                    cost: cheapest.basketCost,
                    color: CHEAPER,
                    tint: CHEAPER_BG,
                  },
                ].map((row) => (
                  <div
                    key={row.role}
                    className="grid items-center gap-x-3"
                    style={{
                      gridTemplateColumns: '1fr auto',
                      padding: '6px 0',
                      borderBottom: `1px solid ${RULE}`,
                    }}
                  >
                    <dt style={{ fontFamily: SANS, fontSize: '14px', color: INK, lineHeight: 1.35 }}>
                      <span style={{ color: INK_MUTED }}>{row.role}: </span>
                      {row.name}
                    </dt>
                    <dd
                      className="tabular-nums"
                      style={{
                        fontFamily: MONO,
                        fontSize: '14px',
                        fontWeight: 500,
                        color: row.color,
                        backgroundColor: row.tint,
                        padding: '3px 10px',
                        margin: 0,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      ${row.cost.toFixed(2)}
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            {perTrip > 0 && (
              <p
                className="tabular-nums"
                style={{
                  fontFamily: MONO,
                  fontSize: '12px',
                  color: INK_MUTED,
                  marginTop: '8px',
                }}
              >
                ${perTrip.toFixed(2)} more per trip × {TRIPS_PER_YEAR} trips a year
              </p>
            )}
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
