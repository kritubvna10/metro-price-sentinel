import { useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { usePriceData, formatPercentMore, type Store } from '../hooks/usePriceData';
import { INK, RULE, CHEAPER, CHEAPER_BG, PRICIER, PRICIER_BG } from '../theme/tokens';

const INTER = "'Inter', sans-serif";
const DM_MONO = "'DM Mono', monospace";

/**
 * Colour is used sparingly so it means something: every bar is a quiet warm
 * grey (3.4:1 on the sheet, above the 3:1 minimum for chart marks), only the
 * priciest store is red, and the cheapest store is a green dot at the baseline.
 * Text stays in ink; the coloured mark beside it carries the meaning.
 */
const BAR_GREY = '#8C8579';

/**
 * The chart sits on a soft wash rather than a box: faded red at the top (the
 * priciest stores) easing into faded green at the bottom (the cheapest), with
 * the edges dissolving into the page.
 */
const WASH_TOP = PRICIER_BG;
const WASH_BOTTOM = CHEAPER_BG;
const WASH_BACKGROUND = `linear-gradient(180deg, ${WASH_TOP} 0%, ${WASH_BOTTOM} 100%)`;
/** Fades all four edges to transparent so the wash has no hard border. */
const WASH_MASK =
  'linear-gradient(to right, transparent, #000 6%, #000 94%, transparent), ' +
  'linear-gradient(to bottom, transparent, #000 5%, #000 95%, transparent)';

/** Soft darkening laid over the wash on the hovered row. */
const HOVER_SHADE = 'rgba(28, 27, 24, 0.05)';

/**
 * Grey for secondary text on the wash. A touch darker than INK_MUTED so it
 * keeps 4.5:1 on the red end too (4.85:1; INK_MUTED is 4.43:1 there).
 */
const CHART_MUTED = '#68645A';

/** Blends two #rrggbb colours; t = 0 gives `a`, t = 1 gives `b`. */
function mixHex(a: string, b: string, t: number): string {
  const channel = (hex: string, i: number): number => Number.parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const parts = [0, 1, 2].map((i) =>
    Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${parts.join('')}`;
}

/** Horizontal room kept at the end of each bar for its value label. */
const LABEL_SPACE = 64;
const BAR_HEIGHT = 14;
const ROW_HEIGHT = 36;

/**
 * Name column width, shared by the axis row and every data row. On phones the
 * name sits above its bar so the bars get the full width.
 */
const ROW_GRID = 'grid grid-cols-1 sm:grid-cols-[176px_1fr] gap-x-3';

interface RowDatum {
  name: string;
  percentMore: number;
  basketCost: number;
}

/** Position along the plot as a CSS length, leaving LABEL_SPACE at the right. */
function along(fraction: number): string {
  return `calc((100% - ${LABEL_SPACE}px) * ${fraction})`;
}

/** Rounds the largest gap up to a clean axis end with 3 to 5 even ticks. */
function niceScale(max: number): { axisMax: number; ticks: number[] } {
  const step = max <= 10 ? 2 : max <= 25 ? 5 : 10;
  const axisMax = Math.max(step, Math.ceil(max / step) * step);
  const ticks: number[] = [];
  for (let t = 0; t <= axisMax; t += step) ticks.push(t);
  return { axisMax, ticks };
}

/** Hairline gridlines and the 0% baseline, drawn behind the bar in each row. */
function Grid({ ticks, axisMax }: { ticks: number[]; axisMax: number }): React.JSX.Element {
  return (
    <>
      {ticks.map((t) => (
        <span
          key={t}
          aria-hidden
          // On phones the name row breaks the lines up, so only the baseline stays.
          className={`absolute top-0 bottom-0 ${t === 0 ? '' : 'hidden sm:block'}`}
          style={{
            left: along(t / axisMax),
            width: '1px',
            backgroundColor: t === 0 ? INK : RULE,
          }}
        />
      ))}
    </>
  );
}

/** One ranked row: store name, a bar from the 0% baseline, its value at the tip. */
function PremiumRow({
  datum,
  axisMax,
  ticks,
  isPriciest,
  rowBg,
  index,
  inView,
}: {
  datum: RowDatum;
  axisMax: number;
  ticks: number[];
  isPriciest: boolean;
  /** The wash colour behind this row, so label patches blend in. */
  rowBg: string;
  index: number;
  inView: boolean;
}): React.JSX.Element {
  const [hovered, setHovered] = useState(false);
  // Only the cheapest store itself (exactly 0%) earns the label; ties at 0 all do.
  const isCheapest = datum.percentMore === 0;
  const fraction = datum.percentMore / axisMax;
  const value = isCheapest ? 'cheapest' : formatPercentMore(datum.percentMore);
  const emphasis = isPriciest || isCheapest || hovered;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={ROW_GRID}
      style={{
        minHeight: `${ROW_HEIGHT}px`,
        backgroundColor: hovered ? HOVER_SHADE : 'transparent',
        transition: 'background-color 0.12s ease',
      }}
    >
      <span
        className="self-center text-left sm:text-right pt-2 sm:py-1"
        style={{
          fontFamily: INTER,
          fontSize: '13px',
          lineHeight: 1.3,
          fontWeight: hovered || isPriciest ? 600 : 400,
          color: INK,
        }}
        title={datum.name}
      >
        {datum.name}
      </span>

      <div className="relative" style={{ minHeight: '28px' }}>
        <Grid ticks={ticks} axisMax={axisMax} />

        {isCheapest ? (
          <span
            aria-hidden
            className="absolute"
            style={{
              left: '-4px',
              top: 'calc(50% - 5px)',
              width: '10px',
              height: '10px',
              borderRadius: '9999px',
              backgroundColor: CHEAPER,
              boxShadow: `0 0 0 2px ${rowBg}`,
            }}
          />
        ) : (
          <motion.span
            aria-hidden
            className="absolute"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: inView ? 1 : 0 }}
            transition={{ duration: 0.7, delay: index * 0.04, ease: 'easeOut' }}
            style={{
              left: '1px',
              top: `calc(50% - ${BAR_HEIGHT / 2}px)`,
              height: `${BAR_HEIGHT}px`,
              width: `calc(${along(fraction)} - 1px)`,
              transformOrigin: 'left center',
              // Square at the baseline, a small rounded data end.
              borderRadius: '0 4px 4px 0',
              backgroundColor: isPriciest ? PRICIER : BAR_GREY,
            }}
          />
        )}

        <span
          className="absolute whitespace-nowrap tabular-nums"
          style={{
            left: `calc(${along(fraction)} + ${isCheapest ? 12 : 8}px)`,
            top: 'calc(50% - 9px)',
            lineHeight: '18px',
            fontFamily: DM_MONO,
            fontSize: '12px',
            fontWeight: emphasis ? 600 : 400,
            color: emphasis ? INK : CHART_MUTED,
            // Same colour as the wash behind it, so gridlines pass behind the text.
            background: hovered
              ? `linear-gradient(${HOVER_SHADE}, ${HOVER_SHADE}), ${rowBg}`
              : rowBg,
            padding: '0 3px',
          }}
        >
          {value}
          {hovered && (
            <span style={{ color: CHART_MUTED, fontWeight: 400 }}>
              {' '}· ${datum.basketCost.toFixed(2)}
            </span>
          )}
        </span>
      </div>
    </div>
  );
}

/** Legend entry: a small mark in the series colour beside ink text. */
function LegendItem({
  mark,
  label,
}: {
  mark: React.ReactNode;
  label: string;
}): React.JSX.Element {
  return (
    <span className="inline-flex items-center gap-2">
      {mark}
      <span style={{ fontFamily: INTER, fontSize: '13px', color: CHART_MUTED }}>{label}</span>
    </span>
  );
}

/** Legend mark shaped like a short bar. */
function BarSwatch({ color }: { color: string }): React.JSX.Element {
  return (
    <span
      aria-hidden
      style={{ width: '14px', height: '10px', borderRadius: '0 3px 3px 0', backgroundColor: color }}
    />
  );
}

export default function StorePremiumChart(): React.JSX.Element | null {
  const { stores, loading } = usePriceData('All');

  // Nothing to chart until the CSV yields priced stores.
  if (loading || !stores.some((store) => store.basketCost > 0)) return null;

  return <StorePremiumBody stores={stores} />;
}

/**
 * The chart itself. Kept separate so it only mounts once the data is loaded:
 * useInView attaches its observer on first render, so the ref'd element must
 * exist then, or the bars never learn they are in view and stay at 0 width.
 */
function StorePremiumBody({ stores }: { stores: Store[] }): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });

  // Most expensive first, so the question "which charge more?" is answered top-down.
  const data: RowDatum[] = stores
    .filter((store) => store.basketCost > 0)
    .map((store) => ({
      name: store.name,
      percentMore: store.percentMore,
      basketCost: store.basketCost,
    }))
    .sort((a, b) => b.percentMore - a.percentMore);
  const maxPercent = Math.max(...data.map((d) => d.percentMore), 0);
  const { axisMax, ticks } = niceScale(maxPercent);

  return (
    <section id="stores" className="py-24">
      <div className="max-w-5xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-3xl font-bold mb-3" style={{ fontFamily: INTER, color: INK }}>
            Which stores charge more?
          </h2>
          <p className="mb-10" style={{ fontFamily: INTER, color: CHART_MUTED }}>
            Each bar is a store&rsquo;s basket price measured against the cheapest
            store in the network. Longer bars cost more; the cheapest store is the
            0% reference.
          </p>

          <div ref={ref} className="relative isolate p-4 sm:p-6">
            {/* The faded red-to-green wash, behind the chart with soft edges. */}
            <div
              aria-hidden
              className="absolute inset-0 -z-10"
              style={{
                background: WASH_BACKGROUND,
                maskImage: WASH_MASK,
                WebkitMaskImage: WASH_MASK,
                maskComposite: 'intersect',
                WebkitMaskComposite: 'source-in',
              }}
            />
            {/* Scale: percent above the cheapest store, aligned to the gridlines. */}
            <div className={ROW_GRID} style={{ marginBottom: '6px' }}>
              <span
                className="hidden sm:inline text-right self-end"
                style={{ fontFamily: INTER, fontSize: '11px', color: CHART_MUTED }}
              >
                Above cheapest
              </span>
              <div className="relative" style={{ height: '18px' }}>
                {ticks.map((t) => (
                  <span
                    key={t}
                    className="absolute bottom-0 tabular-nums"
                    style={{
                      left: along(t / axisMax),
                      transform: t === 0 ? 'none' : 'translateX(-50%)',
                      fontFamily: DM_MONO,
                      fontSize: '11px',
                      color: CHART_MUTED,
                    }}
                  >
                    {t}%
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-col">
              {data.map((datum, index) => (
                <PremiumRow
                  key={datum.name}
                  datum={datum}
                  axisMax={axisMax}
                  ticks={ticks}
                  isPriciest={maxPercent > 0 && datum.percentMore === maxPercent}
                  // Rows sit between the scale and the legend, so map them onto
                  // the middle of the wash.
                  rowBg={mixHex(WASH_TOP, WASH_BOTTOM, 0.06 + (0.86 * (index + 0.5)) / data.length)}
                  index={index}
                  inView={inView}
                />
              ))}
            </div>

            <div
              className="flex flex-wrap gap-x-6 gap-y-2"
              style={{ marginTop: '18px', paddingTop: '14px', borderTop: `1px solid ${RULE}` }}
            >
              <LegendItem mark={<BarSwatch color={PRICIER} />} label="Priciest store" />
              <LegendItem mark={<BarSwatch color={BAR_GREY} />} label="Costs more than the cheapest" />
              <LegendItem
                mark={
                  <span
                    aria-hidden
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '9999px',
                      backgroundColor: CHEAPER,
                    }}
                  />
                }
                label="Cheapest store (0%)"
              />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
