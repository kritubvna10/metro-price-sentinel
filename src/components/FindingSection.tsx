import { motion } from 'framer-motion';
import { usePriceData, storeChoicePremium, withTies } from '../hooks/usePriceData';
import { PRICIER, PRICIER_BG } from '../theme/tokens';

/** Neighbouring sections' grey, so the tinted band fades in and out at its edges. */
const SECTION_GREY = '#F9FAFB';

// Store names often already embed their city (e.g. "Save-On-Foods Maple
// Ridge"), so only append " in {city}" when it isn't already there — avoids
// "Save-On-Foods Maple Ridge in Maple Ridge".
function storeLabel(name: string, city: string): string {
  return name.toLowerCase().includes(city.toLowerCase())
    ? name
    : `${name} in ${city}`;
}

export default function FindingSection(): React.JSX.Element | null {
  const { stores, loading, observationCount } = usePriceData('All');
  const { cheapest, priciest, perTrip, cheapestTies, priciestTies } =
    storeChoicePremium(stores);

  // The finding is the real store-to-store gap; show nothing until the CSV
  // yields two distinct priced stores to compare.
  if (loading || !cheapest || !priciest || cheapest.name === priciest.name) {
    return null;
  }

  const percentMore = Math.round((perTrip / cheapest.basketCost) * 100);

  return (
    <section
      className="py-24"
      style={{
        background: `linear-gradient(180deg, ${SECTION_GREY} 0%, ${PRICIER_BG} 35%, ${PRICIER_BG} 65%, ${SECTION_GREY} 100%)`,
      }}
    >
      <div className="max-w-5xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="max-w-3xl mx-auto text-center"
        >
          <p
            className="text-xs tracking-[0.2em] uppercase mb-8"
            style={{ fontFamily: "'DM Mono', monospace", color: '#6B7280' }}
          >
            Current Finding
          </p>

          <blockquote>
            <p
              className="text-2xl sm:text-3xl lg:text-4xl font-bold leading-snug"
              style={{ fontFamily: "'Inter', sans-serif", color: '#111827' }}
            >
              A household shopping at{' '}
              {withTies(storeLabel(priciest.name, priciest.city), priciestTies)}{' '}
              pays{' '}
              <span style={{ color: PRICIER }}>
                {percentMore}% more (${perTrip.toFixed(2)} per trip)
              </span>{' '}
              for the same basket than one shopping at{' '}
              {withTies(storeLabel(cheapest.name, cheapest.city), cheapestTies)}.
            </p>
          </blockquote>

          <p
            className="mt-8 text-sm"
            style={{ fontFamily: "'DM Mono', monospace", color: '#6B7280' }}
          >
            {withTies(cheapest.name, cheapestTies)} vs {withTies(priciest.name, priciestTies)} · most
            recent snapshot per store ·{' '}
            {observationCount.toLocaleString()} price observations
          </p>
        </motion.div>
      </div>
    </section>
  );
}
