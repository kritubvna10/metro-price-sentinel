import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  latestDates,
  useMasterRows,
  usePriceData,
  TRIPS_PER_YEAR,
  type RawRow,
} from '../hooks/usePriceData';
import { BASKET_OPTIONS } from '../components/dashboard/basketOptions';
import { PAPER, INK, INK_MUTED, RULE, RULE_INK, SERIF, SANS, MONO } from '../theme/tokens';

const REPO_URL = 'https://github.com/kritubvna10/metro-price-sentinel';

const HEADING_STYLE: React.CSSProperties = {
  fontFamily: SERIF,
  fontWeight: 600,
  fontSize: '22px',
  color: INK,
  letterSpacing: '-0.01em',
  marginTop: '36px',
  marginBottom: '12px',
};

const LIST_STYLE: React.CSSProperties = {
  fontFamily: SANS,
  fontSize: '16px',
  color: INK_MUTED,
  lineHeight: 1.65,
  paddingLeft: '20px',
  listStyleType: 'disc',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
};

const FIGURE_STYLE: React.CSSProperties = { fontFamily: MONO, color: INK };

/** Distinct product names in each store's latest small-pack snapshot. */
function countProducts(rows: RawRow[]): number {
  const latest = latestDates(rows);
  const products = new Set<string>();
  for (const row of rows) {
    const name = row.store_name?.trim();
    if (!name || row.collection_date?.trim() !== latest.get(name)) continue;
    if (row.size_type?.trim().toLowerCase() !== 'small') continue;
    const product = row.product_name?.trim();
    if (product) products.add(product);
  }
  return products.size;
}

export default function Methodology(): React.JSX.Element {
  const { rows, loading } = useMasterRows();
  const { storeCount } = usePriceData('All');
  const productCount = useMemo(() => countProducts(rows), [rows]);
  const communities = BASKET_OPTIONS.filter((option) => option !== 'All');

  useEffect(() => {
    const previous = document.title;
    document.title = 'Methodology · Price Sentinel';
    return () => {
      document.title = previous;
    };
  }, []);

  const stores = loading ? 'every tracked' : String(storeCount);

  return (
    <div className="min-h-screen" style={{ backgroundColor: PAPER }}>
      <main className="max-w-[760px] mx-auto px-6 pt-12 pb-20 md:pt-20">
        <Link
          to="/"
          className="inline-flex items-center text-sm transition-opacity hover:opacity-60"
          style={{ fontFamily: SANS, color: INK_MUTED }}
        >
          ← Back to site
        </Link>

        <header className="mt-4">
          <h1
            className="text-[34px] md:text-[42px]"
            style={{
              fontFamily: SERIF,
              fontWeight: 600,
              color: INK,
              lineHeight: 1.1,
              letterSpacing: '-0.015em',
            }}
          >
            Methodology &amp; sources
          </h1>
          <div style={{ borderTop: `2px solid ${RULE_INK}`, marginTop: '16px' }} />
          <div style={{ borderTop: `1px solid ${RULE}`, marginTop: '3px' }} />
        </header>

        <section>
          <h2 style={HEADING_STYLE}>What we track</h2>
          <ul style={LIST_STYLE}>
            <li>
              Grocery prices at <span style={FIGURE_STYLE}>{stores}</span> stores in Metro
              Vancouver. Each store is revisited about every two weeks.
            </li>
            <li>Only small pack sizes are used.</li>
            <li>
              Packs much smaller or larger than the target size are left out of the comparison.
              Walmart pack sizes are worked out from the unit price.
            </li>
            <li>
              {communities.length} community baskets: {communities.join(', ')}. Together they
              use{' '}
              {loading ? (
                'a shared set of'
              ) : (
                <span style={FIGURE_STYLE}>{productCount}</span>
              )}{' '}
              distinct products. Some products appear in more than one basket.
            </li>
            <li>For each store, only its most recent collection is used.</li>
          </ul>
        </section>

        <section>
          <h2 style={HEADING_STYLE}>How stores are compared</h2>
          <ul style={LIST_STYLE}>
            <li>The cheapest store in a basket is the 0% reference.</li>
            <li>Gap % = (store total ÷ cheapest total − 1) × 100.</li>
            <li>
              Only items priced at every one of the{' '}
              {loading ? 'tracked' : <span style={FIGURE_STYLE}>{storeCount}</span>} stores are
              compared, so no store looks
              cheaper just because it is missing items. The dashboard lists the items left out for
              each community.
            </li>
            <li>
              &ldquo;All&rdquo; adds the {communities.length} community baskets together, so a
              product that sits in several baskets is counted once in each.
            </li>
            <li>When a basket has fewer than 4 shared items, no yearly estimate is shown.</li>
            <li>
              Yearly figures = per trip gap × <span style={FIGURE_STYLE}>{TRIPS_PER_YEAR}</span>{' '}
              trips (one trip every two weeks). This is an assumption, not a measured number.
            </li>
            <li>
              Brands and pack sizes can differ by store. Items priced per kg are counted as 1 kg.
              Prices include sale prices on the day of collection.
            </li>
            <li>Stores of the same chain often have the same or very similar prices.</li>
          </ul>
        </section>

        <section>
          <h2 style={HEADING_STYLE}>Sources</h2>
          <ul style={LIST_STYLE}>
            <li>
              Prices were collected by the project from the stores&rsquo; own websites.
            </li>
            <li>
              Code and data are on{' '}
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: INK, textDecoration: 'underline', textUnderlineOffset: '3px' }}
              >
                GitHub
              </a>
              .
            </li>
          </ul>
        </section>
      </main>
    </div>
  );
}
