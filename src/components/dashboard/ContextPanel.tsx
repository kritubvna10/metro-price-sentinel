import { usePriceData } from '../../hooks/usePriceData';
import { PAPER, SHEET, INK, INK_MUTED, RULE, SERIF, SANS } from '../../theme/tokens';

const INTER = SANS;

const CARD_STYLE: React.CSSProperties = {
  backgroundColor: SHEET,
  borderRadius: '0px',
  border: `1px solid ${RULE}`,
  padding: '24px',
  height: '100%',
};

const HEADING_STYLE: React.CSSProperties = {
  fontFamily: SERIF,
  fontWeight: 600,
  fontSize: '20px',
  color: INK,
  lineHeight: 1.25,
  letterSpacing: '-0.01em',
};

const PARAGRAPH_STYLE: React.CSSProperties = {
  fontFamily: INTER,
  fontWeight: 400,
  fontSize: '14px',
  color: INK_MUTED,
  lineHeight: 1.6,
};

/**
 * A caution, not a price signal — so it stays neutral ink (a ruled marginal
 * note), never green/red. Colour on this page only ever means cheaper/pricier.
 */
const HIGHLIGHT_STYLE: React.CSSProperties = {
  fontFamily: INTER,
  fontWeight: 500,
  fontSize: '14px',
  color: INK,
  lineHeight: 1.6,
  backgroundColor: PAPER,
  borderLeft: `3px solid ${INK}`,
  padding: '12px',
  borderRadius: '0px',
};

const FOOTNOTE_STYLE: React.CSSProperties = {
  fontFamily: INTER,
  fontWeight: 400,
  fontSize: '12px',
  color: INK_MUTED,
  lineHeight: 1.5,
};

export default function ContextPanel(): React.JSX.Element {
  const { dateRangeLabel, storeCount, observationCount, loading } = usePriceData('All');
  const footnote =
    loading || observationCount === 0
      ? 'Collected directly from store websites'
      : `Data collected ${dateRangeLabel} · ${storeCount} stores · ${observationCount.toLocaleString()} price observations`;

  return (
    <aside style={CARD_STYLE}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          gap: '14px',
        }}
      >
        <h2 style={HEADING_STYLE}>How to read this</h2>

        <p style={PARAGRAPH_STYLE}>
          0% is the cheapest store in view. Higher percentages mean more
          expensive. The cheapest store is the reference point.
        </p>

        <p style={PARAGRAPH_STYLE}>
          Large values can happen when local shelf prices, package sizes, or
          product availability differ from the cheapest store's available items.
        </p>

        <p style={HIGHLIGHT_STYLE}>
          Use this as a signal for affordability, not as a measure of store
          markup or profit.
        </p>

        <p style={{ ...FOOTNOTE_STYLE, marginTop: 'auto' }}>
          {footnote}
        </p>
      </div>
    </aside>
  );
}
