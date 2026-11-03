import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePriceData } from '../../hooks/usePriceData';
import { PAPER, INK, INK_MUTED, SERIF, SANS } from '../../theme/tokens';

const INTER = SANS;

const HEADING_STYLE: React.CSSProperties = {
  fontFamily: SERIF,
  fontWeight: 600,
  fontSize: '20px',
  color: INK,
  letterSpacing: '-0.01em',
  marginBottom: '14px',
};

const BODY_STYLE: React.CSSProperties = {
  fontFamily: INTER,
  fontWeight: 400,
  fontSize: '15px',
  color: INK_MUTED,
  lineHeight: 1.65,
  maxWidth: '760px',
};

function OutlinedButton(): React.JSX.Element {
  const [hovered, setHovered] = useState(false);
  return (
    <a
      href={`${import.meta.env.BASE_URL}data/sentinel_prices_master.csv`}
      download
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="block w-full text-center md:inline-block md:w-auto"
      style={{
        fontFamily: INTER,
        fontWeight: 600,
        fontSize: '14px',
        color: hovered ? PAPER : INK,
        textDecoration: 'none',
        padding: '11px 20px',
        borderRadius: '0px',
        border: `1px solid ${INK}`,
        backgroundColor: hovered ? INK : 'transparent',
        transition: 'background-color 0.15s ease, color 0.15s ease',
        whiteSpace: 'nowrap',
      }}
    >
      Download Full Dataset CSV
    </a>
  );
}

function MethodologyLink(): React.JSX.Element {
  const [hovered, setHovered] = useState(false);
  return (
    <Link
      to="/methodology"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="block w-full text-center md:inline-block md:w-auto md:text-left"
      style={{
        fontFamily: INTER,
        fontWeight: 600,
        fontSize: '14px',
        color: INK,
        textDecoration: hovered ? 'underline' : 'none',
        textUnderlineOffset: '3px',
        whiteSpace: 'nowrap',
      }}
    >
      Read Methodology
    </Link>
  );
}

export default function MethodologyFooter(): React.JSX.Element {
  const { storeCount, observationCount, snapshotCount, basketCount, dateRangeLabel, loading } =
    usePriceData('All');

  const summary =
    loading || observationCount === 0
      ? 'Prices were collected from Metro Vancouver stores'
      : `Prices were collected from ${storeCount} Metro Vancouver stores over ${dateRangeLabel} — ${observationCount.toLocaleString()} price observations across ${snapshotCount} store snapshots and ${basketCount} community baskets`;

  return (
    <footer
      style={{
        backgroundColor: PAPER,
        borderTop: `2px solid ${INK}`,
      }}
    >
      <div
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '32px',
        }}
      >
        <h2 style={HEADING_STYLE}>About this comparison</h2>

        <p style={BODY_STYLE}>
          {summary}. Store Premium shows how much more a store&rsquo;s basket
          costs than the cheapest store in view for the selected basket &mdash;
          the cheapest store is the 0% reference point.
        </p>

        <p style={{ ...BODY_STYLE, marginTop: '16px' }}>
          This is a baseline comparison, not a claim about store markup, profit,
          or price gouging.
        </p>

        <div className="mt-6 flex flex-col items-stretch gap-4 md:flex-row md:flex-wrap md:items-center md:gap-5">
          <OutlinedButton />
          <MethodologyLink />
        </div>
      </div>
    </footer>
  );
}
