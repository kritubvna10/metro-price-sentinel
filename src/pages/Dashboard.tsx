import { useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import FilterBar, { type FilterKey } from '../components/dashboard/FilterBar';
import { BASKET_OPTIONS } from '../components/dashboard/basketOptions';
import KpiRow from '../components/dashboard/KpiRow';
import PremiumChart from '../components/dashboard/PremiumChart';
import ContextPanel from '../components/dashboard/ContextPanel';
import ForecastPanel from '../components/dashboard/ForecastPanel';
import StoreTable from '../components/dashboard/StoreTable';
import MethodologyFooter from '../components/dashboard/MethodologyFooter';
import { usePriceData } from '../hooks/usePriceData';
import { PAPER, SHEET, INK, INK_MUTED, RULE, RULE_INK, SERIF, SANS } from '../theme/tokens';

// TEMPORARY: remove when the Korean basket has 4 or more items and no single sale price drives the gap.
const KOREAN_PROVISIONAL_NOTE = (itemCount: number): string =>
  `Provisional: this basket has only ${itemCount} items, so one price can move the result a lot. Ground beef is about two thirds of the gap, and the lowest ground beef price (Superstore Seymour Blvd) is a sale price.`;

// TEMPORARY: remove when the Others basket no longer compares different chicken cuts (bone-in on sale vs boneless).
const OTHERS_PROVISIONAL_NOTE =
  "Provisional: chicken breast is about 61% of the gap in this basket. The cheapest store's chicken is a bone-in cut on sale, and the priciest store's is boneless.";

interface Filters {
  city: string;
  basket: string;
  chain: string;
}

const DEFAULT_FILTERS: Filters = {
  city: 'All',
  basket: 'All',
  chain: 'All',
};

/** Converts a display label to a URL-friendly slug (e.g. "South Asian" → "south-asian"). */
function slugify(value: string): string {
  if (value === 'All') return 'all';
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Resolves a URL slug back to its display label, falling back to "All". */
function labelFromSlug(slug: string | null, options: readonly string[]): string {
  if (!slug) return 'All';
  const match = options.find((option) => slugify(option) === slug.toLowerCase());
  return match ?? 'All';
}

/** Builds a sorted "All"-prefixed option list from the given values. */
function toOptions(values: string[]): readonly string[] {
  return ['All', ...Array.from(new Set(values)).sort((a, b) => a.localeCompare(b))];
}

const STATUS_TEXT_STYLE: React.CSSProperties = {
  fontFamily: SANS,
  fontSize: '16px',
  color: INK_MUTED,
  lineHeight: 1.6,
  maxWidth: '360px',
};

/** Shared ruled sheet used for the loading, error, and empty states. */
function StatusCard({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div
      className="mt-6 flex flex-col items-center justify-center gap-4 text-center"
      style={{
        minHeight: '320px',
        backgroundColor: SHEET,
        borderRadius: '0px',
        border: `1px solid ${RULE}`,
        padding: '48px 24px',
      }}
    >
      {children}
    </div>
  );
}

/** Simple rotating ring used while the CSV loads. */
function Spinner(): React.JSX.Element {
  return (
    <span
      className="animate-spin"
      role="status"
      aria-label="Loading"
      style={{
        width: '32px',
        height: '32px',
        borderRadius: '9999px',
        border: `3px solid ${RULE}`,
        borderTopColor: INK,
        display: 'inline-block',
      }}
    />
  );
}

/**
 * Masthead for the dashboard — a newspaper-style nameplate + dateline over a
 * double rule. Replaces the old centered/anonymous header; establishes the
 * "civic price bulletin" identity at the top of the page (this view has no
 * navbar of its own).
 */
function Masthead(): React.JSX.Element {
  return (
    // Stays pinned to the top while the dashboard scrolls beneath it; the paper
    // background keeps content from showing through.
    <div id="dashboard-masthead" className="sticky top-0 z-30 mb-8 pt-4" style={{ backgroundColor: PAPER }}>
      <Link
        to="/"
        className="inline-flex items-center text-sm transition-opacity hover:opacity-60"
        style={{ fontFamily: SANS, color: INK_MUTED }}
      >
        ← Back to the story
      </Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div
          style={{
            fontFamily: SERIF,
            fontWeight: 600,
            fontSize: '24px',
            letterSpacing: '-0.01em',
            color: INK,
            lineHeight: 1,
          }}
        >
          Price Sentinel
        </div>
        <div className="text-right">
          <div
            style={{
              fontFamily: SANS,
              fontSize: '12px',
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: INK,
            }}
          >
            Metro Vancouver, B.C.
          </div>
          <div style={{ fontFamily: SANS, fontSize: '12px', color: INK_MUTED }}>
            A civic grocery-price bulletin
          </div>
        </div>
      </div>

      {/* Double rule — a newspaper device, not a card. */}
      <div style={{ borderTop: `2px solid ${RULE_INK}`, marginTop: '12px' }} />
      <div style={{ borderTop: `1px solid ${RULE}`, marginTop: '3px' }} />
    </div>
  );
}

export default function Dashboard(): React.JSX.Element {
  const [searchParams, setSearchParams] = useSearchParams();

  // The household basket selects which persona's product rows the hook costs,
  // so it is resolved from the URL up front and fed into usePriceData. Its
  // option list (BASKET_OPTIONS) is static, so it needs no loaded data.
  const basket = labelFromSlug(searchParams.get('basket'), BASKET_OPTIONS);
  const { stores: allStores, coverage, loading, error, basketCount } = usePriceData(basket);
  // 'All' shows percentages only; dollar gaps wait for a single community.
  const isAll = basket === 'All';
  // With no item priced at every store there is nothing fair to compare.
  const noSharedItems = coverage.length > 0 && coverage.every((c) => c.compared === 0);

  // Filter dropdown options are derived from whatever the CSV actually contains.
  const cityOptions = useMemo(
    () => toOptions(allStores.map((store) => store.city)),
    [allStores],
  );
  const chainOptions = useMemo(
    () => toOptions(allStores.map((store) => store.chain)),
    [allStores],
  );

  // Resolve filters from the URL. The option lists are dependencies so that
  // slugs resolve to real labels once the data (and its options) have loaded.
  // The per-store filter is intentionally absent here: it lives inside the
  // Store-level results table and only narrows that table, never the KPIs,
  // chart, or these top filters.
  const filters: Filters = useMemo(
    () => ({
      city: labelFromSlug(searchParams.get('city'), cityOptions),
      basket,
      chain: labelFromSlug(searchParams.get('chain'), chainOptions),
    }),
    [searchParams, basket, cityOptions, chainOptions],
  );

  const writeFilters = (next: Filters): void => {
    setSearchParams(
      {
        city: slugify(next.city),
        basket: slugify(next.basket),
        chain: slugify(next.chain),
      },
      { replace: true },
    );
  };

  const handleChange = (key: FilterKey, value: string): void => {
    writeFilters({ ...filters, [key]: value });
  };

  const handleReset = (): void => {
    writeFilters(DEFAULT_FILTERS);
  };

  // Filter the dataset on the store-level fields. "Household Basket" is applied
  // upstream by usePriceData (it changes each store's costed rows), so it is
  // not re-applied here.
  const filteredStores = useMemo(
    () =>
      allStores.filter((store) => {
        if (filters.city !== 'All' && store.city !== filters.city) return false;
        if (filters.chain !== 'All' && store.chain !== filters.chain) return false;
        return true;
      }),
    [allStores, filters],
  );

  const cheapestInView = useMemo(
    () =>
      filteredStores.length > 0
        ? Math.min(...filteredStores.map((s) => s.basketCost))
        : 0,
    [filteredStores],
  );

  const viewStores = useMemo(
    () =>
      filteredStores.map((s) => ({
        ...s,
        percentMore:
          cheapestInView > 0
            ? ((s.basketCost - cheapestInView) / cheapestInView) * 100
            : 0,
      })),
    [filteredStores, cheapestInView],
  );

  const isEmpty = filteredStores.length === 0;

  // Publish the pinned masthead's height as --masthead-h, so sections that pin
  // their own header (the store table) stick just below it at any width.
  useEffect(() => {
    const masthead = document.getElementById('dashboard-masthead');
    if (!masthead) return;
    const root = document.documentElement;
    const update = (): void => {
      root.style.setProperty('--masthead-h', `${masthead.offsetHeight}px`);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(masthead);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--masthead-h');
    };
  }, []);

  // Restore the page title the visitor arrived with when leaving the dashboard.
  useEffect(() => {
    const previous = document.title;
    return () => {
      document.title = previous;
    };
  }, []);

  // Keep the document title in step with how many stores are in view.
  useEffect(() => {
    if (loading) {
      document.title = 'Loading data · Price Sentinel';
      return;
    }
    document.title = isEmpty
      ? 'No matching stores · Price Sentinel'
      : `${filteredStores.length} stores · Price Sentinel`;
  }, [filteredStores.length, isEmpty, loading]);

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: PAPER }}
    >
      <div className="max-w-[1200px] mx-auto px-6 pt-12 md:pt-20">
        <Masthead />

        <header className="mb-8">
          <h1
            className="mb-4 text-[34px] md:text-[46px]"
            style={{
              fontFamily: SERIF,
              fontWeight: 600,
              color: INK,
              lineHeight: 1.1,
              letterSpacing: '-0.015em',
            }}
          >
            Explore your neighbourhood
          </h1>
          <p
            style={{
              fontFamily: SANS,
              fontWeight: 400,
              fontSize: '17px',
              color: INK_MUTED,
              maxWidth: '560px',
              lineHeight: 1.6,
            }}
          >
            Filter by city, household basket, chain, or store to compare grocery
            affordability across Metro Vancouver.
          </p>
        </header>

        <FilterBar
          city={filters.city}
          basket={filters.basket}
          chain={filters.chain}
          cityOptions={cityOptions}
          chainOptions={chainOptions}
          onChange={handleChange}
          onReset={handleReset}
        />

        {loading ? (
          <StatusCard>
            <Spinner />
            <p style={STATUS_TEXT_STYLE}>Loading price data…</p>
          </StatusCard>
        ) : error ? (
          <StatusCard>
            <p style={STATUS_TEXT_STYLE}>
              Couldn&rsquo;t load price data.
              <br />
              {error}
            </p>
          </StatusCard>
        ) : noSharedItems ? (
          <StatusCard>
            <p style={STATUS_TEXT_STYLE}>Not enough shared items to compare.</p>
          </StatusCard>
        ) : isEmpty ? (
          <StatusCard>
            <p style={STATUS_TEXT_STYLE}>
              No stores match these filters.
              <br />
              Try removing one filter or choosing a different city.
            </p>
          </StatusCard>
        ) : (
          <>
            <div className="mt-6">
              <KpiRow
                stores={viewStores}
                cheapestCost={cheapestInView}
                isAll={isAll}
                basketCount={basketCount}
              />
              {(basket === 'Korean' || basket === 'Others') && (
                <p
                  style={{
                    fontFamily: SANS,
                    fontSize: '13px',
                    fontWeight: 400,
                    color: INK_MUTED,
                    lineHeight: 1.5,
                    marginTop: '10px',
                  }}
                >
                  {basket === 'Korean'
                    ? KOREAN_PROVISIONAL_NOTE(allStores[0]?.itemCount ?? 3)
                    : OTHERS_PROVISIONAL_NOTE}
                </p>
              )}
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[3fr_2fr] lg:items-stretch">
              <PremiumChart stores={viewStores} isAll={isAll} basketCount={basketCount} />
              <ContextPanel />
            </div>

            <div className="mt-6">
              <ForecastPanel />
            </div>

            <div className="mt-6 pb-16">
              <StoreTable
                stores={viewStores}
                coverage={coverage}
                isAll={isAll}
                basketCount={basketCount}
              />
            </div>
          </>
        )}
      </div>

      <MethodologyFooter />
    </div>
  );
}
