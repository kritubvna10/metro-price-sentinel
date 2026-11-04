import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import {
  usePriceData,
  storeChoicePremium,
  withTies,
  TRIPS_PER_YEAR,
  type Store,
} from '../hooks/usePriceData';
import {
  PAPER,
  SHEET,
  INK,
  INK_MUTED,
  RULE,
  CHEAPER,
  CHEAPER_BG,
  PRICIER,
  PRICIER_BG,
} from '../theme/tokens';

const INTER = "'Inter', sans-serif";
const DM_MONO = "'DM Mono', monospace";

/** Small uppercase label above a block, the same as the hero's stat box. */
const EYEBROW: React.CSSProperties = {
  fontFamily: INTER,
  fontWeight: 700,
  fontSize: '11px',
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: INK_MUTED,
};

/** Counts up to `target` once `active` becomes true (used on scroll-into-view). */
function useCountUp(target: number, duration: number, active: boolean): number {
  const [value, setValue] = useState(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!active) return;
    const start = performance.now();

    const tick = (now: number): void => {
      const progress = Math.min((now - start) / (duration * 1000), 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(eased * target);
      if (progress < 1) rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration, active]);

  return value;
}

/** One animated basket-cost bar that grows from zero when scrolled into view. */
function BasketBar({
  label,
  cost,
  axisMax,
  color,
  tint,
  inView,
  delay,
}: {
  label: string;
  cost: number;
  axisMax: number;
  color: string;
  tint: string;
  inView: boolean;
  delay: number;
}): React.JSX.Element {
  const widthPct = axisMax > 0 ? (cost / axisMax) * 100 : 0;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <span style={{ fontFamily: INTER, fontSize: '14px', color: INK, lineHeight: 1.35 }}>
          {label}
        </span>
        {/* Value on a soft tinted chip, like the forecast badges. */}
        <span
          className="tabular-nums"
          style={{
            fontFamily: DM_MONO,
            fontSize: '14px',
            fontWeight: 500,
            color,
            backgroundColor: tint,
            padding: '5px 10px',
            whiteSpace: 'nowrap',
          }}
        >
          ${cost.toFixed(2)}
        </span>
      </div>
      <div style={{ height: '10px', backgroundColor: PAPER, width: '100%' }}>
        <motion.div
          initial={{ width: 0 }}
          animate={inView ? { width: `${widthPct}%` } : { width: 0 }}
          transition={{ duration: 0.9, delay, ease: 'easeOut' }}
          // Square at the baseline, a small rounded data end.
          style={{ height: '100%', backgroundColor: color, borderRadius: '0 4px 4px 0' }}
        />
      </div>
    </div>
  );
}

export default function PovertyPenaltySection(): React.JSX.Element | null {
  const { stores, loading } = usePriceData('All');
  const { cheapest, priciest } = storeChoicePremium(stores);

  // Nothing to honestly show until the CSV yields at least two priced stores.
  if (loading || !cheapest || !priciest || cheapest.name === priciest.name) {
    return null;
  }

  return <PenaltyBody stores={stores} />;
}

/**
 * The section itself. Kept separate so it only mounts once the data is loaded:
 * useInView attaches its observer on first render, so the ref'd element must
 * exist then, or the bars and count-up never start.
 */
function PenaltyBody({ stores }: { stores: Store[] }): React.JSX.Element | null {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-120px' });
  const {
    cheapest,
    priciest,
    perTrip: gap,
    annual: annualGap,
    cheapestTies,
    priciestTies,
  } = storeChoicePremium(stores);
  const penalty = useCountUp(gap, 1.2, inView);

  if (!cheapest || !priciest) return null;

  return (
    <section className="py-24">
      <div
        ref={ref}
        className="max-w-5xl mx-auto px-6 grid grid-cols-1 md:grid-cols-[2fr_3fr] gap-12 items-center"
      >
        {/* Left column — the explanation */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="flex flex-col gap-4"
        >
          <h2
            className="text-3xl font-bold"
            style={{ fontFamily: INTER, color: INK }}
          >
            The Store Choice Premium
          </h2>
          <p
            className="text-base leading-relaxed"
            style={{ fontFamily: INTER, color: INK_MUTED }}
          >
            The same basket costs different amounts depending on where you shop.
            A household buying at {withTies(priciest.name, priciestTies)} pays{' '}
            <strong
              className="tabular-nums"
              style={{
                fontFamily: DM_MONO,
                fontWeight: 500,
                color: PRICIER,
                backgroundColor: PRICIER_BG,
                padding: '1px 6px',
              }}
            >
              ${gap.toFixed(2)}
            </strong>{' '}
            more
            per trip than one buying at {withTies(cheapest.name, cheapestTies)} &mdash; for identical
            groceries. Where you shop is a hidden tax.
          </p>
          <p
            className="text-sm leading-relaxed"
            style={{ fontFamily: INTER, color: INK_MUTED }}
          >
            Bulk-vs-small &ldquo;poverty penalty&rdquo; analysis is future work,
            pending structured package-size data across all stores. The figure
            above is the store-to-store gap computed live from the current basket.
          </p>
        </motion.div>

        {/* Right column — the animated comparison */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="flex flex-col gap-6"
          style={{
            backgroundColor: SHEET,
            border: `1px solid ${RULE}`,
            borderTop: `3px solid ${INK}`,
            padding: '28px 28px 24px',
          }}
        >
          <span style={EYEBROW}>Same basket, cost per trip</span>

          <div className="flex flex-col gap-5">
            <BasketBar
              label={`${withTies(cheapest.name, cheapestTies)} (${cheapest.city})`}
              cost={cheapest.basketCost}
              axisMax={priciest.basketCost}
              color={CHEAPER}
              tint={CHEAPER_BG}
              inView={inView}
              delay={0.15}
            />
            <BasketBar
              label={`${withTies(priciest.name, priciestTies)} (${priciest.city})`}
              cost={priciest.basketCost}
              axisMax={priciest.basketCost}
              color={PRICIER}
              tint={PRICIER_BG}
              inView={inView}
              delay={0.35}
            />
          </div>

          {/* The gap between the two stores, made explicit. */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ duration: 0.5, delay: 0.9 }}
            className="flex flex-col"
            style={{ borderTop: `1px solid ${RULE}`, paddingTop: '20px' }}
          >
            <span style={{ fontFamily: INTER, fontSize: '14px', color: INK }}>
              You pay this much more for the same basket
            </span>
            <div className="flex flex-wrap items-baseline gap-x-3" style={{ marginTop: '10px' }}>
              <span
                className="tabular-nums"
                style={{
                  fontFamily: DM_MONO,
                  fontSize: 'clamp(34px, 5vw, 44px)',
                  fontWeight: 500,
                  color: PRICIER,
                  backgroundColor: PRICIER_BG,
                  padding: '4px 12px',
                  lineHeight: 1,
                  letterSpacing: '-0.02em',
                }}
              >
                +${penalty.toFixed(2)}
              </span>
              <span style={{ fontFamily: INTER, fontSize: '15px', color: INK_MUTED }}>
                per trip
              </span>
            </div>
            <span
              className="tabular-nums"
              style={{ fontFamily: DM_MONO, fontSize: '12px', color: INK_MUTED, marginTop: '14px' }}
            >
              ${Math.round(annualGap).toLocaleString()} a year over {TRIPS_PER_YEAR} trips
            </span>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
