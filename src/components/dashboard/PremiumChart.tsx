import { useMemo, useState } from 'react';
import {
  formatPercentMore,
  withTies,
  TRIPS_PER_YEAR,
  tooFewForYearly,
  fewItemsNote,
  type Store,
} from '../../hooks/usePriceData';
import { useIsMobile } from '../../hooks/useIsMobile';
import {
  SHEET,
  INK,
  INK_MUTED,
  RULE,
  RULE_INK,
  SERIF,
  SANS,
  MONO,
  CHEAPER,
  PRICIER,
} from '../../theme/tokens';

export interface PremiumChartProps {
  /** Stores to plot, as aggregated from the master price CSV. */
  stores: Store[];
  /** True for the 'All' basket, which shows percentages only (no per trip or yearly gap). */
  isAll: boolean;
  /** Community baskets in the data, for the "all 7 baskets combined" label. */
  basketCount: number;
}

/** Ruled sheet — a printed price ruler, not a floating shadowed card. */
const CARD_STYLE: React.CSSProperties = {
  backgroundColor: SHEET,
  borderRadius: '0px',
  border: `1px solid ${RULE}`,
  padding: '24px',
};

interface Mark {
  name: string;
  cost: number;
  /** Percentage above the cheapest store in view (0 for the cheapest). */
  percentMore: number;
  /** Horizontal position along the ruler, 0 (cheapest) … 1 (priciest). */
  t: number;
  kind: 'cheapest' | 'priciest' | 'mid';
}

interface RulerModel {
  marks: Mark[];
  min: number;
  max: number;
  ticks: number[];
  cheapest: Mark;
  priciest: Mark;
  /** Other stores sharing the cheapest / priciest total exactly. */
  cheapestTies: number;
  priciestTies: number;
}

/** Totals and per trip gaps, to the cent, e.g. "$206.65". */
function money(n: number): string {
  return `$${n.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Interior ruler ticks and yearly figures, in whole dollars, e.g. "$220". */
function wholeMoney(n: number): string {
  return `$${Math.round(n).toLocaleString('en-CA')}`;
}

/** Rounds a rough step up to a friendly 10/20/25/50/100 increment. */
function niceStep(rough: number): number {
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const base = rough / pow;
  const nice = base <= 1 ? 1 : base <= 2 ? 2 : base <= 2.5 ? 2.5 : base <= 5 ? 5 : 10;
  return nice * pow;
}

/** Builds the ruler: every store as a mark placed by its basket cost per trip. */
function buildModel(stores: Store[]): RulerModel | null {
  if (stores.length === 0) return null;

  const costs = stores.map((s) => s.basketCost);
  const min = Math.min(...costs);
  const max = Math.max(...costs);
  const span = max - min || 1;

  const marks: Mark[] = stores
    .map((s) => {
      const cost = s.basketCost;
      return {
        name: s.name,
        cost,
        percentMore: s.percentMore,
        t: (cost - min) / span,
        // Only an exact 0% is the cheapest; ties at 0 are all cheapest.
        kind:
          s.percentMore === 0
            ? ('cheapest' as const)
            : cost === max
              ? ('priciest' as const)
              : ('mid' as const),
      };
    })
    // Paint mid marks first so the coloured end markers sit on top of the cluster.
    .sort((a, b) => a.cost - b.cost);

  // Interior ruler ticks between min and max (min/max are labelled separately).
  // Skip any that fall too close to either end, so they never collide with the
  // bold min/max labels.
  const step = niceStep(span / 4);
  const ticks: number[] = [];
  for (let v = Math.ceil(min / step) * step; v < max; v += step) {
    const t = (v - min) / span;
    if (t > 0.08 && t < 0.92) ticks.push(v);
  }

  const cheapest = marks.find((m) => m.kind === 'cheapest') ?? marks[0];
  const priciest = marks.find((m) => m.kind === 'priciest') ?? marks[marks.length - 1];

  const cheapestTies = marks.filter((m) => m.kind === 'cheapest').length - 1;
  const priciestTies = marks.filter((m) => m.kind === 'priciest').length - 1;

  return { marks, min, max, ticks, cheapest, priciest, cheapestTies, priciestTies };
}

/** Left offset for a normalized position, inset so edge marks aren't clipped. */
function leftFor(t: number): string {
  const INSET = 10; // px kept clear at each end for the ~7px end markers
  return `calc(${INSET}px + ${t} * (100% - ${INSET * 2}px))`;
}

function EndLabel({
  place,
  name,
  cost,
  suffix,
  color,
  align,
}: {
  place: string;
  name: string;
  cost: number;
  /** "per trip", or "all 7 baskets combined" for the 'All' basket. */
  suffix: string;
  color: string;
  align: 'left' | 'right';
}): React.JSX.Element {
  return (
    <span style={{ display: 'flex', flexDirection: 'column', gap: '2px', textAlign: align }}>
      <span
        style={{
          fontFamily: SANS,
          fontSize: '11px',
          fontWeight: 700,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
          color,
        }}
      >
        {place}
      </span>
      <span style={{ fontFamily: SANS, fontSize: '13px', fontWeight: 600, color: INK }}>
        {name}
      </span>
      <span style={{ fontFamily: MONO, fontSize: '13px', fontWeight: 500, color }}>
        {money(cost)} {suffix}
      </span>
    </span>
  );
}

export default function PremiumChart({
  stores,
  isAll,
  basketCount,
}: PremiumChartProps): React.JSX.Element {
  const isMobile = useIsMobile();
  const model = useMemo(() => buildModel(stores), [stores]);
  const [hover, setHover] = useState<number | null>(null);

  if (!model) {
    return (
      <section style={CARD_STYLE}>
        <p style={{ fontFamily: SANS, fontSize: '14px', color: INK_MUTED }}>
          No stores to compare in this view.
        </p>
      </section>
    );
  }

  const { marks, min, max, ticks, cheapest, priciest, cheapestTies, priciestTies } = model;
  const cheapestName = withTies(cheapest.name, cheapestTies);
  const priciestName = withTies(priciest.name, priciestTies);
  const gap = max - min;
  const yearly = gap * TRIPS_PER_YEAR;
  const combined = `all ${basketCount} baskets combined`;
  const costSuffix = isAll ? combined : 'per trip';
  // Read inside a sentence ("is 39% more"), so without the leading plus sign.
  const gapPercent = formatPercentMore(min > 0 ? (gap / min) * 100 : 0).replace(/^\+/, '');

  // Kept item count is the same for every store in view.
  const itemCount = stores[0]?.itemCount ?? 0;
  const fewItems = tooFewForYearly(isAll, itemCount);

  const summary = isAll
    ? `${marks.length} stores placed by the cost of a comparable basket, ${combined}. ` +
      `The cheapest is ${cheapestName} at ${money(min)}. The priciest is ${priciestName} at ${money(max)}, ` +
      `${gapPercent} more than the cheapest.`
    : fewItems
      ? `${marks.length} stores placed by the cost of a comparable basket per trip. ` +
        `The cheapest is ${cheapestName} at ${money(min)}. The priciest is ${priciestName} at ${money(max)}, ` +
        `${money(gap)} more per trip (${gapPercent} more). ${fewItemsNote(itemCount)}`
      : `${marks.length} stores placed by the cost of a comparable basket per trip. ` +
        `The cheapest is ${cheapestName} at ${money(min)}. The priciest is ${priciestName} at ${money(max)}, ` +
        `${money(gap)} more per trip (${wholeMoney(yearly)} per year over ${TRIPS_PER_YEAR} trips).`;

  return (
    <section style={CARD_STYLE}>
      <header style={{ marginBottom: '28px' }}>
        <h2
          style={{
            fontFamily: SERIF,
            fontWeight: 600,
            fontSize: '24px',
            color: INK,
            lineHeight: 1.2,
            letterSpacing: '-0.01em',
          }}
        >
          How stores compare
        </h2>
        <p
          style={{
            fontFamily: SANS,
            fontWeight: 400,
            fontSize: '14px',
            color: INK_MUTED,
            lineHeight: 1.55,
            marginTop: '6px',
            maxWidth: '620px',
          }}
        >
          Each mark is one store, placed by what a comparable basket costs there, cheapest
          at the left, priciest at the right. Hover a mark to name the store.
        </p>
      </header>

      {/* End-of-ruler callouts: cheapest (left) and priciest (right). */}
      <div className="flex items-start justify-between" style={{ marginBottom: '10px' }}>
        <EndLabel
          place="Cheapest"
          name={cheapestName}
          cost={min}
          suffix={costSuffix}
          color={CHEAPER}
          align="left"
        />
        <EndLabel
          place="Priciest"
          name={priciestName}
          cost={max}
          suffix={costSuffix}
          color={PRICIER}
          align="right"
        />
      </div>

      {/* The ruler itself. role=img + summary; the table below is the data table. */}
      <figure role="img" aria-label={summary} style={{ margin: 0 }}>
        <div style={{ position: 'relative', height: '40px' }}>
          {/* Axis line */}
          <div
            style={{
              position: 'absolute',
              top: '19px',
              left: 0,
              right: 0,
              borderTop: `2px solid ${RULE_INK}`,
            }}
          />

          {/* Store marks. Each is a 24px transparent hit target (comfortable to
              hover) with a smaller visible dot centred inside it. */}
          {marks.map((m, i) => {
            const isEnd = m.kind !== 'mid';
            const active = hover === i;
            const color = m.kind === 'cheapest' ? CHEAPER : m.kind === 'priciest' ? PRICIER : INK;
            const r = isEnd ? 7 : active ? 7 : 5;
            return (
              <div
                key={m.name}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover((h) => (h === i ? null : h))}
                style={{
                  position: 'absolute',
                  top: '20px',
                  left: leftFor(m.t),
                  width: '24px',
                  height: '24px',
                  marginLeft: '-12px',
                  marginTop: '-12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'default',
                  zIndex: isEnd ? 3 : active ? 4 : 1,
                }}
              >
                <span
                  style={{
                    width: `${r * 2}px`,
                    height: `${r * 2}px`,
                    borderRadius: '9999px',
                    backgroundColor: color,
                    opacity: isEnd ? 1 : active ? 1 : 0.45,
                    border: isEnd ? `2px solid ${SHEET}` : 'none',
                    transition: 'opacity 0.12s ease, width 0.12s ease, height 0.12s ease',
                  }}
                />
              </div>
            );
          })}

          {/* Hover tooltip */}
          {hover !== null && marks[hover] && (
            <div
              style={{
                position: 'absolute',
                bottom: '30px',
                left: leftFor(marks[hover].t),
                transform: 'translateX(-50%)',
                backgroundColor: INK,
                color: SHEET,
                padding: '6px 10px',
                whiteSpace: 'nowrap',
                fontFamily: SANS,
                fontSize: '12px',
                fontWeight: 600,
                zIndex: 5,
                pointerEvents: 'none',
              }}
            >
              {marks[hover].name} ·{' '}
              <span style={{ fontFamily: MONO }}>
                {money(marks[hover].cost)}
                {isAll ? '' : ' per trip'}
              </span>
              {marks[hover].percentMore > 0 && (
                <span style={{ fontFamily: MONO, color: '#E8A99C' }}>
                  {' '}
                  {formatPercentMore(marks[hover].percentMore)}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Ruler tick labels: min, nice interior ticks, max. */}
        <div style={{ position: 'relative', height: '20px', marginTop: '4px' }}>
          <span
            style={{
              position: 'absolute',
              left: leftFor(0),
              transform: 'translateX(-2px)',
              fontFamily: MONO,
              fontSize: isMobile ? '11px' : '12px',
              fontWeight: 600,
              color: INK,
            }}
          >
            {money(min)}
          </span>
          {!isMobile &&
            ticks.map((v) => (
              <span
                key={v}
                style={{
                  position: 'absolute',
                  left: leftFor((v - min) / (gap || 1)),
                  transform: 'translateX(-50%)',
                  fontFamily: MONO,
                  fontSize: '12px',
                  color: INK_MUTED,
                }}
              >
                {wholeMoney(v)}
              </span>
            ))}
          <span
            style={{
              position: 'absolute',
              right: 0,
              transform: 'translateX(2px)',
              fontFamily: MONO,
              fontSize: isMobile ? '11px' : '12px',
              fontWeight: 600,
              color: INK,
            }}
          >
            {money(max)}
          </span>
        </div>
      </figure>

      <footer
        style={{
          marginTop: '20px',
          paddingTop: '16px',
          borderTop: `1px solid ${RULE}`,
        }}
      >
        {isAll ? (
          <p style={{ fontFamily: SANS, fontSize: '13px', color: INK_MUTED, lineHeight: 1.6 }}>
            The priciest total ({combined}) is{' '}
            <span style={{ fontFamily: MONO, fontWeight: 600, color: PRICIER }}>
              {gapPercent}
            </span>{' '}
            more than the cheapest. Pick a community to see per trip and yearly dollar figures.
          </p>
        ) : fewItems ? (
          <p style={{ fontFamily: SANS, fontSize: '13px', color: INK_MUTED, lineHeight: 1.6 }}>
            The priciest basket costs{' '}
            <span style={{ fontFamily: MONO, fontWeight: 600, color: PRICIER }}>
              {money(gap)} per trip
            </span>{' '}
            more than the cheapest, or{' '}
            <span style={{ fontFamily: MONO, fontWeight: 600, color: PRICIER }}>{gapPercent}</span>{' '}
            more. {fewItemsNote(itemCount)}
          </p>
        ) : (
          <p style={{ fontFamily: SANS, fontSize: '13px', color: INK_MUTED, lineHeight: 1.6 }}>
            The priciest basket costs{' '}
            <span style={{ fontFamily: MONO, fontWeight: 600, color: PRICIER }}>
              {money(gap)} per trip
            </span>{' '}
            more than the cheapest. That is about{' '}
            <span style={{ fontFamily: MONO, fontWeight: 600, color: INK }}>{wholeMoney(yearly)}</span>{' '}
            per year ({TRIPS_PER_YEAR} trips) for a comparable basket.
          </p>
        )}
      </footer>
    </section>
  );
}
