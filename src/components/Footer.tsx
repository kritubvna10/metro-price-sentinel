import { usePriceData } from '../hooks/usePriceData';
import { PAPER, INK, SERIF, SANS, MONO } from '../theme/tokens';

/** Muted paper tints for secondary text on the dark ink colophon. */
const PAPER_60 = 'rgba(243,239,230,0.62)';
const PAPER_45 = 'rgba(243,239,230,0.45)';
const HAIRLINE = 'rgba(243,239,230,0.18)';

export default function Footer(): React.JSX.Element {
  const { storeCount, dateRangeLabel, loading } = usePriceData('All');
  const trackedLabel =
    loading || storeCount === 0
      ? 'Metro Vancouver grocery prices'
      : `${storeCount} stores tracked · ${dateRangeLabel}`;

  const linkStyle: React.CSSProperties = {
    fontFamily: SANS,
    borderColor: HAIRLINE,
    color: PAPER,
    textDecoration: 'none',
  };

  return (
    <footer style={{ backgroundColor: INK }}>
      <div className="max-w-5xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-10">
          {/* Left */}
          <div className="flex flex-col gap-2">
            <p style={{ fontFamily: SERIF, fontWeight: 600, fontSize: '22px', color: PAPER }}>
              Price Sentinel
            </p>
            <p className="text-sm" style={{ fontFamily: SANS, color: PAPER_60 }}>
              Independent civic data — Metro Vancouver
            </p>
            <p className="text-sm" style={{ fontFamily: MONO, color: PAPER_45 }}>
              {trackedLabel}
            </p>
          </div>

          {/* Center */}
          <div className="flex flex-col gap-3">
            <a
              href={`${import.meta.env.BASE_URL}data/sentinel_prices_master.csv`}
              download
              className="px-4 py-2 rounded-none text-sm font-medium border transition-colors hover:bg-white/10 text-left"
              style={linkStyle}
            >
              Download Full Dataset CSV
            </a>
            <button
              type="button"
              className="px-4 py-2 rounded-none text-sm font-medium border transition-colors hover:bg-white/10 text-left"
              style={linkStyle}
            >
              Methodology &amp; Sources
            </button>
            <a
              href="https://github.com/kritubvnasharma/metro-price-sentinel"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-none text-sm font-medium border transition-colors hover:bg-white/10 text-left"
              style={linkStyle}
            >
              GitHub Repository
            </a>
          </div>

          {/* Right */}
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold mb-1" style={{ fontFamily: SANS, color: PAPER }}>
              Data sources:
            </p>
            <p className="text-sm" style={{ fontFamily: SANS, color: PAPER_60 }}>
              Statistics Canada Table 18-10-0245-01
            </p>
            <p className="text-sm" style={{ fontFamily: SANS, color: PAPER_60 }}>
              Store prices: Direct collection via scraping
            </p>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t py-5 text-center" style={{ borderColor: HAIRLINE }}>
        <p
          className="text-xs max-w-2xl mx-auto px-6 leading-relaxed"
          style={{ fontFamily: MONO, color: PAPER_45 }}
        >
          Independent civic data. Prices collected directly from store websites; some are
          approximate. Not affiliated with any retailer.
        </p>
      </div>
    </footer>
  );
}
