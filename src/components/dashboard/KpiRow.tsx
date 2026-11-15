import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  formatPercentMore,
  tiesWith,
  withTies,
  TRIPS_PER_YEAR,
  tooFewForYearly,
  fewItemsNote,
  type Store,
} from '../../hooks/usePriceData';
import {
  SHEET,
  INK,
  INK_MUTED,
  RULE,
  SANS,
  MONO,
  CHEAPER,
  PRICIER,
} from '../../theme/tokens';

export interface KpiRowProps {
  /** Stores in view, as aggregated from the master price CSV. */
  stores: Store[];
  /** Lowest basket cost across the data — the comparison reference point. */
  cheapestCost: number;
  /**
   * True when the 'All' basket is selected. 'All' shows percentages only, so
   * the yearly figure waits for a single community.
   */
  isAll: boolean;
  /** Community baskets in the data, for the "all 7 baskets combined" label. */
  basketCount: number;
}

const INTER = SANS;
const DM_MONO = MONO;

interface KpiValues {
  /** Cheapest basket cost in view (the reference store's cost). */
  cheapestCost: number;
  /** Name of the store achieving the cheapest basket cost. */
  bestValueStore: string;
  /** Largest percentage any store sits above the cheapest one. */
  maxPercentMore: number;
  /** Gap between the most and least expensive baskets, in dollars per trip. */
  perTripGap: number;
  /** Per trip gap between the most and least expensive baskets, times the trips in a year. */
  yearlyImpact: number;
}

/** Recomputes the headline KPIs from the stores currently in view. */
function computeKpis(stores: Store[], cheapestCost: number): KpiValues {
  const bestValue = stores.reduce((best, store) =>
    store.basketCost < best.basketCost ? store : best,
  );
  const highestBasketCost = stores.reduce(
    (max, store) => Math.max(max, store.basketCost),
    0,
  );
  const maxPercentMore = stores.reduce(
    (max, store) => Math.max(max, store.percentMore),
    0,
  );

  return {
    cheapestCost,
    bestValueStore: withTies(bestValue.name, tiesWith(stores, bestValue)),
    maxPercentMore,
    perTripGap: highestBasketCost - cheapestCost,
    yearlyImpact: Math.round((highestBasketCost - cheapestCost) * TRIPS_PER_YEAR),
  };
}

/**
 * The four KPIs render as one connected panel rather than four separate cards.
 * The panel is clipped with square corners; a 1px grid gap reveals the panel's
 * divider color between cells, so they read as a single unit at every breakpoint.
 */
const PANEL_STYLE: React.CSSProperties = {
  backgroundColor: RULE,
  borderRadius: '0px',
  border: `1px solid ${RULE}`,
  overflow: 'hidden',
};

const CELL_STYLE: React.CSSProperties = {
  backgroundColor: SHEET,
  padding: '20px',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
};

const LABEL_STYLE: React.CSSProperties = {
  fontFamily: INTER,
  fontSize: '13px',
  fontWeight: 600,
  color: INK_MUTED,
};

const DESCRIPTION_STYLE: React.CSSProperties = {
  fontFamily: INTER,
  fontSize: '13px',
  fontWeight: 400,
  color: INK_MUTED,
  lineHeight: 1.5,
};

/** Neutral ink for small gaps above the cheapest store, red as the gap grows. */
function premiumColor(pct: number): string {
  return pct > 5 ? PRICIER : INK;
}

/** Formats a basket cost to the cent, e.g. "$206.65". */
function formatCost(amount: number): string {
  return `$${amount.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Formats a signed dollar amount, e.g. "+$2,184". */
function formatDollars(amount: number): string {
  const sign = amount > 0 ? '+' : amount < 0 ? '−' : '';
  return `${sign}$${Math.abs(Math.round(amount)).toLocaleString('en-CA')}`;
}

/**
 * Crossfades its content whenever `animationKey` changes, so KPI figures
 * transition smoothly as filters narrow the store set.
 */
function AnimatedValue({
  animationKey,
  style,
  children,
}: {
  animationKey: string | number;
  style: React.CSSProperties;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <span style={{ display: 'inline-flex', overflow: 'hidden', flexShrink: 0 }}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={animationKey}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          style={{ display: 'inline-block', ...style }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export default function KpiRow({
  stores,
  cheapestCost,
  isAll,
  basketCount,
}: KpiRowProps): React.JSX.Element {
  const {
    cheapestCost: cheapest,
    bestValueStore,
    maxPercentMore,
    perTripGap,
    yearlyImpact,
  } = useMemo(() => computeKpis(stores, cheapestCost), [stores, cheapestCost]);

  // Kept item count is the same for every store in view.
  const itemCount = stores[0]?.itemCount ?? 0;
  const fewItems = tooFewForYearly(isAll, itemCount);
  const premiumHue = premiumColor(maxPercentMore);
  const yearlyHue =
    yearlyImpact > 0 ? PRICIER : yearlyImpact < 0 ? CHEAPER : INK;

  return (
    <section style={PANEL_STYLE}>
      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        style={{ gap: '1px', backgroundColor: RULE }}
      >
      {/* Card 1 — Selected basket cost */}
      <article style={CELL_STYLE}>
        <span style={LABEL_STYLE}>Selected basket cost</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: '6px' }}>
          <AnimatedValue
            animationKey={cheapest}
            style={{
              fontFamily: DM_MONO,
              fontSize: '36px',
              fontWeight: 600,
              color: INK,
              lineHeight: 1,
            }}
          >
            {formatCost(cheapest)}
          </AnimatedValue>
          <span style={{ fontFamily: DM_MONO, fontSize: '13px', color: INK_MUTED, whiteSpace: 'nowrap' }}>
            {isAll ? `all ${basketCount} baskets combined` : 'per trip'}
          </span>
        </div>
        <p style={DESCRIPTION_STYLE}>
          {isAll
            ? `Cost of all ${basketCount} baskets combined at the cheapest store in view.`
            : 'Cost of the selected household basket at the cheapest store in view.'}
        </p>
      </article>

      {/* Card 2 — Best-value store */}
      <article style={CELL_STYLE}>
        <span style={LABEL_STYLE}>Best-value store</span>
        <AnimatedValue
          animationKey={bestValueStore}
          style={{
            fontFamily: INTER,
            fontSize: '20px',
            fontWeight: 700,
            color: INK,
            lineHeight: 1.25,
          }}
        >
          {bestValueStore}
        </AnimatedValue>
        <p style={DESCRIPTION_STYLE}>
          Lowest observed basket cost for the current filters.
        </p>
      </article>

      {/* Card 3 — Most expensive vs cheapest */}
      <article style={CELL_STYLE}>
        <span style={LABEL_STYLE}>Most expensive vs cheapest</span>
        <AnimatedValue
          animationKey={formatPercentMore(maxPercentMore)}
          style={{
            fontFamily: DM_MONO,
            fontSize: '36px',
            fontWeight: 600,
            color: premiumHue,
            lineHeight: 1,
          }}
        >
          {formatPercentMore(maxPercentMore)}
        </AnimatedValue>
        <p style={DESCRIPTION_STYLE}>
          How much more the priciest store charges than the cheapest in view.
        </p>
      </article>

      {/* Card 4 — Estimated yearly impact */}
      <article style={CELL_STYLE}>
        <span style={LABEL_STYLE}>Estimated yearly impact</span>
        {isAll || fewItems ? (
          <p
            style={{
              fontFamily: INTER,
              fontSize: '18px',
              fontWeight: 600,
              color: INK,
              lineHeight: 1.3,
            }}
          >
            {isAll ? 'Pick a community to see a yearly figure' : fewItemsNote(itemCount)}
          </p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: '6px' }}>
            <AnimatedValue
              animationKey={formatDollars(yearlyImpact)}
              style={{
                fontFamily: DM_MONO,
                fontSize: '36px',
                fontWeight: 600,
                color: yearlyHue,
                lineHeight: 1,
              }}
            >
              {formatDollars(yearlyImpact)}
            </AnimatedValue>
            <span style={{ fontFamily: DM_MONO, fontSize: '13px', color: INK_MUTED, whiteSpace: 'nowrap' }}>
              per year ({TRIPS_PER_YEAR} trips)
            </span>
          </div>
        )}
        <p style={DESCRIPTION_STYLE}>
          {isAll ? (
            <>Yearly figure = per trip gap times {TRIPS_PER_YEAR} trips (one every two weeks).</>
          ) : fewItems ? (
            <>
              Per trip gap of{' '}
              <span style={{ fontFamily: DM_MONO, color: INK }}>{formatCost(perTripGap)}</span>{' '}
              between the most and least expensive baskets in view.
            </>
          ) : (
            <>
              Per trip gap of{' '}
              <span style={{ fontFamily: DM_MONO, color: INK }}>{formatCost(perTripGap)}</span>{' '}
              between the most and least expensive baskets in view, times {TRIPS_PER_YEAR} trips
              (one every two weeks).
            </>
          )}
        </p>
      </article>
      </div>
    </section>
  );
}
