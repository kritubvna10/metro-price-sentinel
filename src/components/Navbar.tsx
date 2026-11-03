import { useEffect, useState } from 'react';
import { usePriceData } from '../hooks/usePriceData';
import { PAPER, INK, INK_MUTED, SERIF, SANS } from '../theme/tokens';

export default function Navbar(): React.JSX.Element {
  const [scrolled, setScrolled] = useState(false);
  const { storeCount, dateRangeLabel, loading } = usePriceData('All');
  const summary =
    loading || storeCount === 0
      ? 'Metro Vancouver, B.C.'
      : `${storeCount} stores · ${dateRangeLabel}`;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-200"
      style={{
        borderBottom: `2px solid ${INK}`,
        backdropFilter: scrolled ? 'blur(8px)' : 'none',
        backgroundColor: scrolled ? 'rgba(243,239,230,0.9)' : PAPER,
      }}
    >
      <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
        <span
          style={{
            fontFamily: SERIF,
            fontWeight: 600,
            fontSize: '19px',
            letterSpacing: '-0.01em',
            color: INK,
          }}
        >
          Price Sentinel
        </span>
        <span
          className="hidden sm:block"
          style={{ fontFamily: SANS, fontSize: '13px', color: INK_MUTED }}
        >
          {summary}
        </span>
      </div>
    </nav>
  );
}
