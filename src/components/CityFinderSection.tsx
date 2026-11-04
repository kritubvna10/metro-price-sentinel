import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  usePriceData,
  formatPercentMore,
  tiesWith,
  withTies,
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

/** Best-value store for a city, derived live from the master price CSV. */
interface CityBest {
  name: string;
  bestStore: string;
  /** Best store's percentage above the cheapest store overall (exactly 0 for the cheapest). */
  percentMore: number;
  /** Number of stores tracked in the city. */
  storeCount: number;
}

/** Groups loaded stores by city and picks the cheapest store in each. */
function buildCityBest(stores: Store[]): CityBest[] {
  const byCity = new Map<string, Store[]>();
  for (const store of stores) {
    if (store.city === 'Other') continue;
    const list = byCity.get(store.city) ?? [];
    list.push(store);
    byCity.set(store.city, list);
  }

  const result: CityBest[] = [];
  for (const [city, list] of byCity) {
    const best = list.reduce((b, s) => (s.percentMore < b.percentMore ? s : b));
    result.push({
      name: city,
      bestStore: withTies(best.name, tiesWith(list, best)),
      percentMore: best.percentMore,
      storeCount: list.length,
    });
  }

  return result.sort((a, b) => a.name.localeCompare(b.name));
}

/** Generates a short, data-driven insight line for the selected city. */
/**
 * A colour strip per city, like the community basket cards. The first seven
 * are the persona colours in their order; the last three come from the same
 * palette. Keyed by name so a city always keeps its colour.
 */
const CITY_COLOR: Record<string, string> = {
  Burnaby: '#F97316',
  Coquitlam: '#EF4444',
  Delta: '#8B5CF6',
  Langley: '#06B6D4',
  'Maple Ridge': '#10B981',
  'New Westminster': '#F59E0B',
  'North Vancouver': '#64748B',
  Richmond: '#3B82F6',
  Surrey: '#EC4899',
  Vancouver: '#84CC16',
};

/** A city's strip colour, or a neutral rule for a city not in the map. */
function cityColor(name: string): string {
  return CITY_COLOR[name] ?? RULE;
}

function insightFor(city: CityBest): string {
  if (city.storeCount === 1) {
    return city.percentMore === 0
      ? 'Only 1 store tracked here. It has the cheapest basket overall.'
      : 'Only 1 store tracked here.';
  }
  const stores = `${city.storeCount} stores`;
  if (city.percentMore === 0) {
    return `Home to the cheapest basket overall. Best value among ${stores} tracked here.`;
  }
  return `Most affordable of ${stores} tracked here, though still above the cheapest store overall.`;
}

export default function CityFinderSection(): React.JSX.Element {
  const { stores, loading } = usePriceData('All');
  const cities = useMemo(() => buildCityBest(stores), [stores]);
  const [selectedName, setSelectedName] = useState<string | null>(null);

  const selected = cities.find((city) => city.name === selectedName) ?? null;

  const handleSelect = (name: string): void => {
    setSelectedName((prev) => (prev === name ? null : name));
  };

  return (
    <section className="py-24">
      <div className="max-w-5xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
        >
          <h2
            className="text-3xl font-bold mb-3"
            style={{ fontFamily: "'Inter', sans-serif", color: INK }}
          >
            Find the best value store near you
          </h2>
          <p className="mb-8" style={{ fontFamily: "'Inter', sans-serif", color: INK_MUTED }}>
            Select your city to see the best-value store and a quick insight. Updated
            automatically from the latest collected prices.
          </p>

          {loading ? (
            <p style={{ fontFamily: "'DM Mono', monospace", color: INK_MUTED }}>
              Loading latest prices…
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                {cities.map((city) => {
                  const isSelected = selected?.name === city.name;
                  return (
                    <button
                      key={city.name}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleSelect(city.name)}
                      className="px-4 py-3 rounded-none font-medium text-sm transition-all duration-200 text-left border"
                      // Selection is not a price signal, so it uses ink rather than
                      // green or red (those stay reserved for cheaper and pricier).
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        backgroundColor: isSelected ? INK : SHEET,
                        // Colour strip along the top, like the basket cards. Each
                        // side is set explicitly so selection never repaints it.
                        borderStyle: 'solid',
                        borderWidth: '4px 1px 1px',
                        borderColor: `${cityColor(city.name)} ${isSelected ? INK : RULE} ${isSelected ? INK : RULE}`,
                        color: isSelected ? PAPER : INK,
                      }}
                    >
                      {city.name}
                    </button>
                  );
                })}
              </div>

              <AnimatePresence>
                {selected && (
                  <motion.div
                    key={selected.name}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.3 }}
                    className="rounded-none border p-8"
                    style={{
                      backgroundColor: SHEET,
                      borderStyle: 'solid',
                      borderWidth: '4px 1px 1px',
                      borderColor: `${cityColor(selected.name)} ${RULE} ${RULE}`,
                    }}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                      <div>
                        <h3
                          className="text-2xl font-bold mb-1"
                          style={{ fontFamily: "'Inter', sans-serif", color: INK }}
                        >
                          {selected.name}
                        </h3>
                        <p className="text-sm mb-3" style={{ color: INK_MUTED }}>
                          Best Value Store:{' '}
                          <span className="font-semibold" style={{ color: INK }}>
                            {selected.bestStore}
                          </span>
                        </p>
                        <p style={{ fontFamily: "'Inter', sans-serif", color: INK_MUTED }}>
                          {insightFor(selected)}
                        </p>
                      </div>

                      <span
                        className="inline-flex items-center px-4 py-2 rounded-none text-sm font-bold shrink-0 self-start"
                        style={{
                          fontFamily: "'DM Mono', monospace",
                          backgroundColor: selected.percentMore === 0 ? CHEAPER_BG : PRICIER_BG,
                          color: selected.percentMore === 0 ? CHEAPER : PRICIER,
                        }}
                      >
                        {selected.percentMore === 0
                          ? 'cheapest overall'
                          : `${formatPercentMore(selected.percentMore)} vs cheapest`}
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </motion.div>
      </div>
    </section>
  );
}
