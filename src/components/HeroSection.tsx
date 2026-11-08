import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronDown, Download } from 'lucide-react';
import { usePriceData, storeChoicePremium, withTies } from '../hooks/usePriceData';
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

/**
 * Grey for labels inside the faded-red stat box. A touch darker than INK_MUTED
 * so it keeps 4.5:1 contrast on PRICIER_BG (4.85:1; INK_MUTED is 4.43:1).
 */
const BOX_MUTED = '#68645A';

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
  const { stores, storeCount, basketCount } = usePriceData('All');
  const { perTrip, cheapest, priciest, cheapestTies, priciestTies } =
    storeChoicePremium(stores);
  // The 'All' basket shows percentages only: how much more the priciest
  // store charges than the cheapest, as a whole percent.
  const percentMore =
    cheapest && cheapest.basketCost > 0
      ? Math.round((perTrip / cheapest.basketCost) * 100)
      : 0;
  const reduced = usePrefersReducedMotion();
  const animated = useCountUp(percentMore, 1.5, !reduced);
  const count = reduced ? percentMore : animated;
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
              A comparable basket of food, priced at{' '}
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

          {/* Right: the headline stat on a faded red wash. The big number
              leads; the two stores and the arithmetic below show where it comes
              from. Figures are plain coloured text: red for the premium and the
              priciest store, green for the cheapest. */}
          <motion.figure
            {...rise(0.24)}
            className="relative isolate"
            style={{
              padding: '18px 28px 16px',
              margin: 0,
            }}
          >
            {/* A faded red wash with soft edges instead of a box. */}
            <div
              aria-hidden
              className="absolute inset-0 -z-10"
              style={{
                // All faded red; only the edges fade out.
                background: PRICIER_BG,
                maskImage:
                  'linear-gradient(to right, transparent, #000 8%, #000 92%, transparent), ' +
                  'linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)',
                WebkitMaskImage:
                  'linear-gradient(to right, transparent, #000 8%, #000 92%, transparent), ' +
                  'linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)',
                maskComposite: 'intersect',
                WebkitMaskComposite: 'source-in',
              }}
            />
            <figcaption
              className="uppercase"
              style={{
                fontFamily: SANS,
                fontWeight: 700,
                fontSize: '11px',
                letterSpacing: '0.08em',
                color: BOX_MUTED,
              }}
            >
              The store-choice premium
            </figcaption>

            <div className="flex flex-wrap items-baseline gap-x-3" style={{ marginTop: '4px' }}>
              <span
                className="tabular-nums"
                style={{
                  fontFamily: MONO,
                  fontWeight: 500,
                  fontSize: 'clamp(38px, 5vw, 48px)',
                  // Plain red figure, no chip behind it.
                  color: PRICIER,
                  lineHeight: 1,
                  letterSpacing: '-0.02em',
                }}
              >
                {Math.round(count)}%
              </span>
            </div>

            <p
              style={{
                fontFamily: SANS,
                fontSize: '14px',
                color: INK,
                lineHeight: 1.5,
                marginTop: '6px',
                maxWidth: 'none',
              }}
            >
              more for a comparable basket at the priciest store than at the cheapest.
            </p>

            {cheapest && priciest && (
              <dl
                style={{
                  marginTop: '10px',
                  borderTop: `1px solid ${RULE}`,
                }}
              >
                {[
                  {
                    role: 'Priciest',
                    name: withTies(priciest.name, priciestTies),
                    cost: priciest.basketCost,
                    color: PRICIER,
                  },
                  {
                    role: 'Cheapest',
                    name: withTies(cheapest.name, cheapestTies),
                    cost: cheapest.basketCost,
                    color: CHEAPER,
                  },
                ].map((row) => (
                  <div
                    key={row.role}
                    className="grid items-center gap-x-3"
                    style={{
                      gridTemplateColumns: '1fr auto',
                      padding: '4px 0',
                      borderBottom: `1px solid ${RULE}`,
                    }}
                  >
                    <dt style={{ fontFamily: SANS, fontSize: '14px', color: INK, lineHeight: 1.35 }}>
                      <span style={{ color: BOX_MUTED }}>{row.role}: </span>
                      {row.name}
                    </dt>
                    <dd
                      className="tabular-nums"
                      style={{
                        fontFamily: MONO,
                        fontSize: '14px',
                        fontWeight: 500,
                        // Plain coloured figure, no chip behind it.
                        color: row.color,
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

            {cheapest && priciest && (
              <p
                style={{
                  fontFamily: SANS,
                  fontSize: '12px',
                  color: BOX_MUTED,
                  marginTop: '6px',
                }}
              >
                Totals are all {basketCount} community baskets combined.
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
