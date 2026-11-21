import { useEffect, useMemo, useState } from 'react';
import Papa from 'papaparse';

/** Per-store aggregate derived from the raw price rows in the master CSV. */
export interface Store {
  /** Store name, taken verbatim from the `store_name` column. */
  name: string;
  /** City derived from the store name (see `deriveCity`). */
  city: string;
  /** Retail chain derived from the store name (see `deriveChain`). */
  chain: string;
  /** Sum of `price_cad` over the basket's compared items (those priced at every store). */
  basketCost: number;
  /** Number of items summed into `basketCost` (the same for every store). */
  itemCount: number;
  /** Percentage by which `basketCost` exceeds the cheapest store's cost (0% for the cheapest). */
  percentMore: number;
}

/** How much of one community basket can be compared across every store. */
export interface BasketCoverage {
  /** Persona display string, e.g. "South Asian". */
  persona: string;
  /** Items priced at every store, and so summed into each store's total. */
  compared: number;
  /** All items in the basket's latest small-pack snapshots. */
  total: number;
  /** Items left out: not priced at every store, or on the exclusion list. */
  leftOut: LeftOutItem[];
  /** Stores in the comparison, for "priced at N of {storeTotal} stores". */
  storeTotal: number;
}

/** One item a community basket could not compare across every store. */
export interface LeftOutItem {
  product: string;
  /** Stores with a price for this item in their latest snapshot. */
  pricedAt: number;
  /** Set when the item is excluded on purpose (see EXCLUDED_ITEMS). */
  excludedReason: string | null;
}

export interface PriceData {
  stores: Store[];
  /** Per-community coverage for the selected basket (all seven for 'All'). */
  coverage: BasketCoverage[];
  loading: boolean;
  error: string | null;
  /** Lowest `basketCost` across all stores — the comparison reference point. */
  cheapestCost: number;
  /** Human-readable collection window, e.g. "May–July 2026" (full-file span). */
  dateRangeLabel: string;
  /** Distinct stores present in the file (basket-independent). */
  storeCount: number;
  /** Rows with `available` TRUE and `price_cad` above 0 (basket-independent). */
  observationCount: number;
  /** Distinct store × collection_date snapshots in the file (basket-independent). */
  snapshotCount: number;
  /** Distinct persona baskets present in the file (basket-independent). */
  basketCount: number;
}

/** One row of the master CSV; only the columns we aggregate on are typed. */
export interface RawRow {
  store_name: string;
  product_name: string;
  price_cad: string;
  available: string;
  persona: string;
  size_type: string;
  collection_date: string;
  /** Pack size vs the target size. Optional so older files without it still load. */
  pack_ratio?: string;
  /** Pack window result: IN, OUT, NA, NA_BULK, NA_UNAVAILABLE or UNKNOWN. Optional, as above. */
  pack_status?: string;
}

const CSV_URL = `${import.meta.env.BASE_URL}data/sentinel_prices_master.csv`;

/** Bi-weekly shopping trips in a year — the multiplier behind annual figures. */
export const TRIPS_PER_YEAR = 26;

/**
 * A single community basket needs at least this many shared items before a
 * yearly figure is shown. Below it, the per trip gap and percentage still show.
 */
export const MIN_ITEMS_FOR_YEARLY = 4;

/** True when a single community basket is too small for a yearly figure. */
export function tooFewForYearly(isAll: boolean, itemCount: number): boolean {
  return !isAll && itemCount < MIN_ITEMS_FOR_YEARLY;
}

/** Note shown in place of the yearly figure for a small basket. */
export function fewItemsNote(itemCount: number): string {
  return `Based on only ${itemCount} ${itemCount === 1 ? 'item' : 'items'}, so no yearly estimate is shown.`;
}

/**
 * Maps the slug values emitted by the basket dropdown / URL (e.g. `south-asian`)
 * to the exact persona display strings used in the CSV's `persona` column. The
 * filter compares against display strings, so a raw slug would match no rows.
 */
const PERSONA_BY_SLUG: Record<string, string> = {
  'south-asian': 'South Asian',
  chinese: 'Chinese',
  filipino: 'Filipino',
  korean: 'Korean',
  european: 'European',
  indigenous: 'Indigenous',
  others: 'Others',
};

/**
 * Exact store name to city map. Names match the CSV's `store_name` column
 * verbatim (after trimming), so no store is guessed from a substring.
 */
const CITY_BY_STORE: Record<string, string> = {
  'CHALO! FreshCo 138 St & 72 Ave': 'Surrey',
  'FreshCo No 2 & Blundell': 'Richmond',
  'No Frills Burnaby Hastings': 'Burnaby',
  'No Frills Coquitlam': 'Coquitlam',
  'No Frills Delta': 'Delta',
  'No Frills Hastings Vancouver': 'Vancouver',
  'No Frills Surrey': 'Surrey',
  'Real Canadian Superstore Seymour Blvd': 'North Vancouver',
  'Save-On-Foods Cambie Street Vancouver': 'Vancouver',
  'Save-On-Foods Coquitlam': 'Coquitlam',
  'Save-On-Foods Delta': 'Delta',
  'Save-On-Foods Fleetwood Surrey': 'Surrey',
  'Save-On-Foods Langley': 'Langley',
  'Save-On-Foods Lonsdale': 'North Vancouver',
  'Save-On-Foods Maple Ridge': 'Maple Ridge',
  'Save-On-Foods New Westminster': 'New Westminster',
  'Superstore Guildford Surrey': 'Surrey',
  // Store name in the data says Burnaby; rename in the pipeline later.
  'Superstore Lougheed Burnaby': 'Coquitlam',
  'Superstore Richmond': 'Richmond',
  'Walmart Langley': 'Langley',
  'Walmart Surrey': 'Surrey',
  'Walmart Surrey Downtown': 'Surrey',
};

/**
 * Items kept out of every comparison, keyed by persona + product, with the
 * reason shown in the left out note.
 * Excluded until the data uses one unit. Can return when fixed.
 */
const EXCLUDED_ITEMS: Record<string, string> = {
  // Priced per kg at 16 stores and "each" at 6, so totals would mix units.
  'Filipino|Eggplant': 'priced in different units',
};

/** Looks up a store's city; unknown stores fall back to 'Other' with a warning. */
function deriveCity(name: string): string {
  const city = CITY_BY_STORE[name.trim()];
  if (city) return city;
  console.warn(`No city mapped for store "${name}"; showing it as Other.`);
  return 'Other';
}

/** Maps a store name to its retail chain using the substrings in the name. */
function deriveChain(name: string): string {
  if (name.includes('Superstore') || name.includes('Real Canadian')) return 'Loblaws';
  if (name.includes('No Frills')) return 'No Frills';
  if (name.includes('Save-On-Foods')) return 'Save-On-Foods';
  if (name.includes('Walmart')) return 'Walmart';
  if (name.includes('FreshCo') || name.includes('CHALO')) return 'FreshCo';
  return 'Other';
}

/**
 * History-aware costing. The master CSV accumulates weekly snapshots, so a
 * store can appear under several `collection_date` values. We cost only each
 * store's most recent snapshot; older snapshots stay in the file for trend
 * analysis but must not be summed into the current basket (that would
 * double-count). collection_date is ISO YYYY-MM-DD, so string max == latest.
 */
export function latestDates(rows: RawRow[]): Map<string, string> {
  const latestDateByStore = new Map<string, string>();
  for (const row of rows) {
    const name = row.store_name?.trim();
    const date = row.collection_date?.trim();
    if (!name || !date) continue;
    const current = latestDateByStore.get(name);
    if (!current || date > current) latestDateByStore.set(name, date);
  }
  return latestDateByStore;
}

/**
 * True when a row is a real, positive shelf price.
 * Pack window rule: a row with pack_status exactly "OUT" (pack much smaller or
 * larger than the target size) is not priced. Every other status counts as before.
 */
function hasPrice(row: RawRow): boolean {
  if (row.pack_status?.trim() === 'OUT') return false;
  return row.available?.trim().toUpperCase() === 'TRUE' && Number(row.price_cad?.trim()) > 0;
}

/**
 * Folds the raw rows into per-store basket costs on a shared item list.
 *
 * Rows are narrowed to each store's latest snapshot and to `size_type ===
 * 'small'` (small-pack prices reflect what a household actually pays, not
 * bulk). An item is persona + product. Only items with a price at EVERY store
 * are kept, so no store looks cheaper just because it is missing items. A
 * community basket is its kept items; 'All' is the seven community baskets
 * added together (a product in several baskets counts once in each). Each
 * store's `basketCost` sums its prices for those items, `cheapestCost` is the
 * lowest total, and `percentMore` is each store's gap above it.
 */
export function buildStores(
  rows: RawRow[],
  selectedBasket: string,
): { stores: Store[]; cheapestCost: number; coverage: BasketCoverage[] } {
  const latestDateByStore = latestDates(rows);

  // Resolve the (possibly slug-formatted) selection to the CSV's persona string.
  const persona =
    selectedBasket === 'All'
      ? 'All'
      : PERSONA_BY_SLUG[selectedBasket.toLowerCase()] ?? selectedBasket;

  // Items per persona, and each store's price (in whole cents) per item key.
  const productsByPersona = new Map<string, Set<string>>();
  const centsByStore = new Map<string, Map<string, number>>();
  for (const name of latestDateByStore.keys()) centsByStore.set(name, new Map());

  for (const row of rows) {
    if (row.size_type?.trim().toLowerCase() !== 'small') continue;
    const name = row.store_name?.trim();
    const rowPersona = row.persona?.trim();
    const product = row.product_name?.trim();
    if (!name || !rowPersona || !product) continue;

    // Skip rows that aren't part of this store's latest snapshot.
    if (row.collection_date?.trim() !== latestDateByStore.get(name)) continue;

    const products = productsByPersona.get(rowPersona) ?? new Set<string>();
    products.add(product);
    productsByPersona.set(rowPersona, products);

    if (!hasPrice(row)) continue;
    const key = `${rowPersona}|${product}`;
    const prices = centsByStore.get(name);
    // Sum whole cents so equal baskets tie exactly (0% means truly cheapest).
    const cents = Math.round(Number(row.price_cad) * 100);
    if (prices) prices.set(key, (prices.get(key) ?? 0) + cents);
  }

  const storePrices = Array.from(centsByStore.values());
  const pricedAt = (key: string): number =>
    storePrices.filter((prices) => prices.has(key)).length;

  // Kept items and coverage for each community in the selection.
  const personas = Array.from(productsByPersona.keys())
    .filter((p) => persona === 'All' || p === persona)
    .sort((a, b) => a.localeCompare(b));
  const keptKeys: string[] = [];
  const coverage: BasketCoverage[] = personas.map((p) => {
    const products = Array.from(productsByPersona.get(p) ?? []).sort((a, b) =>
      a.localeCompare(b),
    );
    const missing: LeftOutItem[] = [];
    const excluded: LeftOutItem[] = [];
    for (const product of products) {
      const key = `${p}|${product}`;
      const count = pricedAt(key);
      const reason = EXCLUDED_ITEMS[key] ?? null;
      if (reason) excluded.push({ product, pricedAt: count, excludedReason: reason });
      else if (storePrices.length > 0 && count === storePrices.length) keptKeys.push(key);
      else missing.push({ product, pricedAt: count, excludedReason: null });
    }
    // Excluded items are listed after the ones some stores do not price.
    const leftOut = [...missing, ...excluded];
    return {
      persona: p,
      compared: products.length - leftOut.length,
      total: products.length,
      leftOut,
      storeTotal: storePrices.length,
    };
  });

  // First pass: per-store basket cost over the kept items.
  // Stores are listed A to Z so that ties always resolve to the same store.
  const partial = Array.from(centsByStore.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, prices]) => ({
      name,
      city: deriveCity(name),
      chain: deriveChain(name),
      basketCost: keptKeys.reduce((sum, key) => sum + (prices.get(key) ?? 0), 0) / 100,
      itemCount: keptKeys.length,
    }));

  // The cheapest store anchors the comparison.
  const cheapestCost =
    partial.length > 0
      ? Math.min(...partial.map((store) => store.basketCost))
      : 0;

  // Second pass: how much more each store costs than the cheapest one.
  const stores: Store[] = partial.map((store) => ({
    ...store,
    percentMore:
      cheapestCost > 0 ? ((store.basketCost - cheapestCost) / cheapestCost) * 100 : 0,
  }));

  return { stores, cheapestCost, coverage };
}

/**
 * Formats a store's gap above the cheapest store: one decimal under 10%
 * (e.g. "+0.4%"), whole numbers from 10% up. Only an exact 0 reads as the
 * cheapest; callers decide the label for that case.
 */
export function formatPercentMore(pct: number): string {
  if (pct <= 0) return '0%';
  if (pct < 9.95) {
    const oneDecimal = pct.toFixed(1);
    return oneDecimal === '0.0' ? '+<0.1%' : `+${oneDecimal}%`;
  }
  return `+${Math.round(pct)}%`;
}

/** The store-to-store price gap for one costed basket, plus its annual scale. */
export interface StoreChoicePremium {
  cheapest: Store | null;
  priciest: Store | null;
  /** Priciest basket minus cheapest basket, in dollars per trip. */
  perTrip: number;
  /** `perTrip` scaled across a year of bi-weekly trips. */
  annual: number;
  /** Other stores with exactly the cheapest total. */
  cheapestTies: number;
  /** Other stores with exactly the priciest total. */
  priciestTies: number;
}

/** Number of stores other than `store` with exactly the same basket total. */
export function tiesWith(stores: Store[], store: Store): number {
  return stores.filter((s) => s.name !== store.name && s.basketCost === store.basketCost)
    .length;
}

/** "Walmart Langley" or, when others share the total, "Walmart Langley (tied with 1 other)". */
export function withTies(name: string, others: number): string {
  if (others <= 0) return name;
  return `${name} (tied with ${others} ${others === 1 ? 'other' : 'others'})`;
}

/**
 * Derives the "store choice premium": how much more the most expensive store
 * charges than the cheapest for the same costed basket. Returns zeros until at
 * least two distinct stores carry a positive basket cost, so callers never show
 * a gap invented from a single store.
 */
export function storeChoicePremium(stores: Store[]): StoreChoicePremium {
  const priced = stores.filter((store) => store.basketCost > 0);
  if (priced.length === 0) {
    return {
      cheapest: null,
      priciest: null,
      perTrip: 0,
      annual: 0,
      cheapestTies: 0,
      priciestTies: 0,
    };
  }

  let cheapest = priced[0];
  let priciest = priced[0];
  for (const store of priced) {
    if (store.basketCost < cheapest.basketCost) cheapest = store;
    if (store.basketCost > priciest.basketCost) priciest = store;
  }

  const perTrip =
    cheapest.name === priciest.name ? 0 : priciest.basketCost - cheapest.basketCost;
  return {
    cheapest,
    priciest,
    perTrip,
    annual: perTrip * TRIPS_PER_YEAR,
    cheapestTies: tiesWith(priced, cheapest),
    priciestTies: tiesWith(priced, priciest),
  };
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Formats a "Month YYYY" from an ISO `YYYY-MM-DD` string, or '' if unparseable. */
function monthYear(iso: string): { month: string; year: string } | null {
  const [year, month] = iso.split('-');
  const index = Number.parseInt(month, 10) - 1;
  if (!year || Number.isNaN(index) || index < 0 || index > 11) return null;
  return { month: MONTHS[index], year };
}

/**
 * Builds a compact collection-window label from the full span of
 * `collection_date` values, e.g. "May–July 2026", "July 2026", or
 * "December 2025–January 2026". Returns '' when no dates are present.
 */
export function formatDateRange(rows: RawRow[]): string {
  let min = '';
  let max = '';
  for (const row of rows) {
    const date = row.collection_date?.trim();
    if (!date) continue;
    if (!min || date < min) min = date;
    if (!max || date > max) max = date;
  }
  if (!min) return '';

  const start = monthYear(min);
  const end = monthYear(max);
  if (!start || !end) return '';

  if (start.year === end.year) {
    return start.month === end.month
      ? `${start.month} ${start.year}`
      : `${start.month}–${end.month} ${start.year}`;
  }
  return `${start.month} ${start.year}–${end.month} ${end.year}`;
}

// --- Shared master-CSV loader -------------------------------------------------
// The CSV is static for the life of a page load, so we fetch + parse it once and
// share the parsed rows across every hook instance. This keeps usePriceData the
// single source of truth for all displayed totals without each section (hero,
// navbar, footer, dashboard, persona cards…) re-downloading a ~1 MB file.

let cachedRows: RawRow[] | null = null;
let inflight: Promise<RawRow[]> | null = null;

function loadMasterRows(): Promise<RawRow[]> {
  if (cachedRows) return Promise.resolve(cachedRows);
  if (!inflight) {
    inflight = fetch(CSV_URL)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Failed to load price data (${response.status})`);
        }
        return response.text();
      })
      .then((text) => {
        const parsed = Papa.parse<RawRow>(text, {
          header: true,
          skipEmptyLines: true,
        });
        cachedRows = parsed.data;
        return cachedRows;
      })
      .catch((err) => {
        inflight = null; // allow a later retry after a transient failure
        throw err;
      });
  }
  return inflight;
}

interface MasterRows {
  rows: RawRow[];
  loading: boolean;
  error: string | null;
}

/** Loads (once) and returns the raw master-CSV rows shared across the app. */
export function useMasterRows(): MasterRows {
  const [rows, setRows] = useState<RawRow[]>(cachedRows ?? []);
  const [loading, setLoading] = useState(cachedRows === null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Initial state already reflects "loading" when the cache is cold, so the
    // effect only resolves the shared load — no synchronous setState here.
    if (cachedRows) return;
    let cancelled = false;

    loadMasterRows()
      .then((loaded) => {
        if (!cancelled) {
          setRows(loaded);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load price data');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { rows, loading, error };
}

/**
 * Loads the master price CSV, aggregates it per store, and derives the cheapest
 * basket cost, each store's percentage above it, and file-level descriptors
 * (collection window, store/observation/snapshot counts).
 *
 * `selectedBasket` selects which persona's basket to cost. When it is 'All',
 * every community's kept items are included; otherwise only that community's
 * (see `buildStores`). The file-level descriptors are basket-independent.
 */
export function usePriceData(selectedBasket: string = 'All'): PriceData {
  const { rows, loading, error } = useMasterRows();

  const { stores, cheapestCost, coverage } = useMemo(
    () => buildStores(rows, selectedBasket),
    [rows, selectedBasket],
  );

  const meta = useMemo(() => {
    const storeNames = new Set<string>();
    const snapshots = new Set<string>();
    const baskets = new Set<string>();
    let priced = 0;
    for (const row of rows) {
      const name = row.store_name?.trim();
      const date = row.collection_date?.trim();
      const persona = row.persona?.trim();
      if (hasPrice(row)) priced += 1;
      if (name) storeNames.add(name);
      if (persona) baskets.add(persona);
      if (name && date) snapshots.add(`${name} ${date}`);
    }
    return {
      dateRangeLabel: formatDateRange(rows),
      storeCount: storeNames.size,
      observationCount: priced,
      snapshotCount: snapshots.size,
      basketCount: baskets.size,
    };
  }, [rows]);

  return { stores, coverage, loading, error, cheapestCost, ...meta };
}
