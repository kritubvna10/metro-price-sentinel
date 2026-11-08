import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Table2 } from 'lucide-react';
import {
  formatPercentMore,
  type BasketCoverage,
  type LeftOutItem,
  type Store,
} from '../../hooks/usePriceData';
import {
  PAPER,
  SHEET,
  INK,
  INK_MUTED,
  RULE,
  RULE_INK,
  SERIF,
  SANS,
  MONO,
  CHEAPER,
  CHEAPER_BG,
  PRICIER,
  PRICIER_BG,
  PRICIER_DEEP,
  FOCUS_RING,
} from '../../theme/tokens';

export interface StoreTableProps {
  /** Stores to list, as aggregated from the master price CSV. */
  stores: Store[];
  /** Which items each selected community compares, and which it leaves out. */
  coverage: BasketCoverage[];
  /** True for the 'All' basket: costs are all community baskets combined. */
  isAll: boolean;
  /** Community baskets in the data, for the "all 7 baskets combined" label. */
  basketCount: number;
}

type SortKey = 'best' | 'expensive' | 'alpha';

interface SortOption {
  key: SortKey;
  label: string;
}

const SORT_OPTIONS: SortOption[] = [
  { key: 'best', label: 'Best value' },
  { key: 'expensive', label: 'Most expensive' },
  { key: 'alpha', label: 'A-Z' },
];

interface ColumnDef {
  label: string;
  align: 'left' | 'right';
  /** Hidden below the `md` breakpoint to keep the table readable on phones. */
  hideOnMobile: boolean;
  /**
   * Share of the table width. The pinned column headings and the rows are two
   * separate fixed-layout tables, so both use these widths to stay aligned.
   */
  width: string;
}

const COLUMNS: ColumnDef[] = [
  { label: 'Store', align: 'left', hideOnMobile: false, width: '36%' },
  { label: 'City', align: 'left', hideOnMobile: true, width: '17%' },
  { label: 'Chain', align: 'left', hideOnMobile: true, width: '15%' },
  { label: 'Basket cost', align: 'right', hideOnMobile: false, width: '15%' },
  { label: 'Store premium', align: 'right', hideOnMobile: false, width: '17%' },
];

/**
 * Fixed column widths (md:table-fixed) apply from md up, where the column
 * headings sit in a separate pinned table. On phones the table lays out
 * normally and scrolls sideways inside the card.
 */
const TABLE_STYLE: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
};

/** Tailwind utility that collapses a cell on mobile and restores it at `md`. */
const HIDE_ON_MOBILE = 'hidden md:table-cell';

/**
 * Ruled sheet — a printed table, not a floating shadowed card. No overflow
 * clipping, so the pinned header can stick while the rows scroll.
 */
const CARD_STYLE: React.CSSProperties = {
  backgroundColor: SHEET,
  borderRadius: '0px',
  border: `1px solid ${RULE}`,
};

function sortStores(source: Store[], key: SortKey): Store[] {
  const copy = [...source];
  switch (key) {
    case 'best':
      return copy.sort((a, b) => a.basketCost - b.basketCost);
    case 'expensive':
      return copy.sort((a, b) => b.basketCost - a.basketCost);
    case 'alpha':
      return copy.sort((a, b) => a.name.localeCompare(b.name));
  }
}

interface ChipStyle {
  background: string;
  color: string;
  label: string;
}

/**
 * Maps a store's gap above the cheapest store to a chip. Colour is reserved for
 * the two ends of the price signal only: green marks the cheapest store, red
 * marks a clearly pricier one. Everything in between stays neutral ink so the
 * green/red cue never becomes background noise.
 */
function premiumChip(percentMore: number): ChipStyle {
  if (percentMore <= 0) {
    return { background: CHEAPER_BG, color: CHEAPER, label: '0% — cheapest' };
  }

  const label = formatPercentMore(percentMore);

  if (percentMore > 10) {
    return { background: PRICIER_BG, color: PRICIER, label };
  }

  // Small gap: neutral, uncoloured — reads as "near the cheapest".
  return { background: 'transparent', color: INK_MUTED, label };
}

function PremiumChip({ percentMore }: { percentMore: number }): React.JSX.Element {
  const chip = premiumChip(percentMore);
  return (
    <span
      style={{
        display: 'inline-block',
        fontFamily: MONO,
        fontWeight: 500,
        fontSize: '13px',
        lineHeight: 1,
        padding: '6px 10px',
        borderRadius: '0px',
        backgroundColor: chip.background,
        color: chip.color,
        whiteSpace: 'nowrap',
      }}
    >
      {chip.label}
    </span>
  );
}

function SortPill({
  option,
  active,
  onSelect,
}: {
  option: SortOption;
  active: boolean;
  onSelect: (key: SortKey) => void;
}): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={() => onSelect(option.key)}
      aria-pressed={active}
      style={{
        fontFamily: SANS,
        fontWeight: 600,
        fontSize: '13px',
        lineHeight: 1,
        padding: '9px 16px',
        borderRadius: '0px',
        border: `1px solid ${active ? INK : RULE}`,
        cursor: 'pointer',
        backgroundColor: active ? INK : 'transparent',
        color: active ? PAPER : INK_MUTED,
        transition: 'background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease',
      }}
    >
      {option.label}
    </button>
  );
}

/** Store dropdown, relocated here from the top filter bar. */
function StoreFilter({
  store,
  storeOptions,
  onStoreChange,
}: {
  store: string;
  storeOptions: readonly string[];
  onStoreChange: (value: string) => void;
}): React.JSX.Element {
  const [focused, setFocused] = useState(false);

  return (
    // One line, with the same padding, text size and border as the sort
    // buttons beside it, so all four controls share one height.
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        backgroundColor: PAPER,
        border: `1px solid ${focused ? INK : RULE}`,
        borderRadius: '0px',
        padding: '9px 16px',
        cursor: 'pointer',
        minWidth: '220px',
        boxShadow: focused ? FOCUS_RING : 'none',
        transition: 'box-shadow 0.15s ease, border-color 0.15s ease',
      }}
    >
      <span
        style={{
          fontFamily: SANS,
          fontSize: '13px',
          lineHeight: 1,
          fontWeight: 600,
          color: INK_MUTED,
        }}
      >
        Store
      </span>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', flex: 1 }}>
        <select
          value={store}
          onChange={(e) => onStoreChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            appearance: 'none',
            WebkitAppearance: 'none',
            MozAppearance: 'none',
            border: 'none',
            outline: 'none',
            background: 'transparent',
            fontFamily: SANS,
            fontSize: '13px',
            lineHeight: 1,
            fontWeight: 600,
            color: INK,
            cursor: 'pointer',
            width: '100%',
            // Room on the right for the chevron.
            padding: '0 22px 0 0',
          }}
        >
          {storeOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <ChevronDown
          size={14}
          color={INK_MUTED}
          style={{ position: 'absolute', right: 0, pointerEvents: 'none' }}
        />
      </div>
    </label>
  );
}

const TH_STYLE: React.CSSProperties = {
  fontFamily: SANS,
  fontWeight: 600,
  fontSize: '13px',
  color: INK_MUTED,
  textAlign: 'left',
  padding: '12px 24px',
  whiteSpace: 'nowrap',
};

const TD_TEXT_STYLE: React.CSSProperties = {
  fontFamily: SANS,
  fontSize: '14px',
  color: INK_MUTED,
  padding: '16px 24px',
  verticalAlign: 'middle',
};

const TD_NUM_STYLE: React.CSSProperties = {
  ...TD_TEXT_STYLE,
  fontFamily: MONO,
  textAlign: 'right',
  color: INK,
};

function StoreRow({ store }: { store: Store }): React.JSX.Element {
  const [hovered, setHovered] = useState(false);

  return (
    <tr
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        backgroundColor: hovered ? PAPER : 'transparent',
        borderTop: `1px solid ${RULE}`,
        transition: 'background-color 0.12s ease',
      }}
    >
      <td style={{ ...TD_TEXT_STYLE, fontWeight: 600, color: INK, width: COLUMNS[0].width }}>
        {store.name}
      </td>
      <td className={HIDE_ON_MOBILE} style={{ ...TD_TEXT_STYLE, width: COLUMNS[1].width }}>
        {store.city}
      </td>
      <td className={HIDE_ON_MOBILE} style={{ ...TD_TEXT_STYLE, width: COLUMNS[2].width }}>
        {store.chain}
      </td>
      <td style={{ ...TD_NUM_STYLE, width: COLUMNS[3].width }}>${store.basketCost.toFixed(2)}</td>
      <td style={{ ...TD_TEXT_STYLE, textAlign: 'right', width: COLUMNS[4].width }}>
        <PremiumChip percentMore={store.percentMore} />
      </td>
    </tr>
  );
}

const NOTE_STYLE: React.CSSProperties = {
  fontFamily: SANS,
  fontSize: '13px',
  color: INK_MUTED,
  lineHeight: 1.6,
};

/** "Napa Cabbage (priced at 20 of 22 stores)", or the exclusion reason. */
function leftOutLabel(item: LeftOutItem, storeTotal: number): string {
  return item.excludedReason
    ? `${item.product} (${item.excludedReason})`
    : `${item.product} (priced at ${item.pricedAt} of ${storeTotal} stores)`;
}

function leftOutList(c: BasketCoverage): string {
  return c.leftOut.map((item) => leftOutLabel(item, c.storeTotal)).join(', ');
}

/** One community's line: "7 of 10 items compared. Left out: ...". */
function coverageText(c: BasketCoverage): string {
  if (c.compared === 0) return 'Not enough shared items to compare.';
  const count = `${c.compared} of ${c.total} items compared.`;
  return c.leftOut.length === 0 ? count : `${count} Left out: ${leftOutList(c)}.`;
}

/** Shown under the table: what "comparable" means for these totals. */
const COMPARABLE_NOTE =
  'Brands and pack sizes can differ by store. Items priced per kg are counted as 1 kg. ' +
  'Prices include sale prices on the day of collection.';

/**
 * Explains which items the totals above are built on. Every store is summed
 * over the same items, so the note lists what had to be left out.
 */
function CoverageNote({ coverage }: { coverage: BasketCoverage[] }): React.JSX.Element | null {
  if (coverage.length === 0) return null;

  if (coverage.length === 1) {
    return <p style={NOTE_STYLE}>{coverageText(coverage[0])}</p>;
  }

  const compared = coverage.reduce((sum, c) => sum + c.compared, 0);
  const total = coverage.reduce((sum, c) => sum + c.total, 0);
  const withGaps = coverage.filter((c) => c.leftOut.length > 0);

  return (
    <div style={NOTE_STYLE}>
      <p>
        {compared} of {total} items compared.
        {withGaps.length > 0 && ' Left out:'}
      </p>
      {withGaps.length > 0 && (
        <ul style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {withGaps.map((c) => (
            <li key={c.persona}>
              <span style={{ fontWeight: 600, color: INK }}>{c.persona}:</span>{' '}
              {c.compared === 0 ? 'Not enough shared items to compare.' : leftOutList(c)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Collapsed entry point, the same look as the Price forecast panel. */
function EntryButton({
  onOpen,
  storeCount,
}: {
  onOpen: () => void;
  storeCount: number;
}): React.JSX.Element {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-expanded={false}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        width: '100%',
        textAlign: 'left',
        border: 'none',
        borderRadius: '0px',
        cursor: 'pointer',
        padding: '18px 24px',
        backgroundColor: hovered ? PAPER : SHEET,
        transition: 'background-color 0.15s ease',
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <Table2 size={20} color={INK} aria-hidden />
        <span style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: '16px', color: INK }}>
            Store-level results
          </span>
          <span style={{ fontFamily: SANS, fontSize: '13px', color: INK_MUTED }}>
            Sort and compare all {storeCount} stores in this analysis.
          </span>
        </span>
      </span>
      <ChevronRight size={20} color={INK_MUTED} aria-hidden />
    </button>
  );
}

export default function StoreTable({
  stores,
  coverage,
  isAll,
  basketCount,
}: StoreTableProps): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('best');

  // The store filter is local to this section: it only narrows the table rows
  // and never touches the top filters, KPI cards, or comparison chart. Its
  // options are the stores currently in view (after the top City / Basket /
  // Chain filters), so it always offers a consistent, non-empty set.
  const [selectedStore, setSelectedStore] = useState('All');
  const storeOptions = useMemo<readonly string[]>(
    () => ['All', ...stores.map((s) => s.name).sort((a, b) => a.localeCompare(b))],
    [stores],
  );
  // Guard against a stale selection once the top filters change the store set.
  const activeStore = stores.some((s) => s.name === selectedStore)
    ? selectedStore
    : 'All';

  const sorted = useMemo(() => {
    const scoped =
      activeStore === 'All'
        ? stores
        : stores.filter((s) => s.name === activeStore);
    return sortStores(scoped, sortKey);
  }, [stores, sortKey, activeStore]);

  if (!open) {
    return <EntryButton onOpen={() => setOpen(true)} storeCount={stores.length} />;
  }

  const headRow = (
    <tr style={{ borderTop: `2px solid ${RULE_INK}`, borderBottom: `2px solid ${RULE_INK}` }}>
      {COLUMNS.map((column) => (
        <th
          key={column.label}
          scope="col"
          className={column.hideOnMobile ? HIDE_ON_MOBILE : undefined}
          style={{
            ...TH_STYLE,
            textAlign: column.align,
            width: column.width,
          }}
        >
          {column.label}
        </th>
      ))}
    </tr>
  );

  return (
    <section style={CARD_STYLE} aria-label="Store-level results">
      {/* Pinned while the rows scroll: the title, controls and column headings
          stay just under the dashboard masthead (its height is published as
          --masthead-h by the Dashboard page). Only from md up: on a phone the
          pinned block would cover half the screen. */}
      <div
        className="md:sticky z-20"
        style={{ top: 'var(--masthead-h, 0px)', backgroundColor: SHEET }}
      >
        <header
          style={{
            padding: '24px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <div>
            <h2
              style={{
                fontFamily: SERIF,
                fontWeight: 600,
                fontSize: '24px',
                color: INK,
                lineHeight: 1.2,
                letterSpacing: '-0.01em',
              }}
            >
              Store-level results
            </h2>
            <p
              style={{
                fontFamily: SANS,
                fontWeight: 400,
                fontSize: '14px',
                color: INK_MUTED,
                lineHeight: 1.55,
                marginTop: '6px',
              }}
            >
              Sort and compare stores in this analysis.
              {isAll && ` Basket cost is all ${basketCount} baskets combined.`}
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-end',
              gap: '12px',
            }}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-full text-right"
              style={{
                fontFamily: SANS,
                fontWeight: 600,
                fontSize: '13px',
                // Dark red, a deeper shade of the site's pricier red.
              color: PRICIER_DEEP,
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              Hide table
            </button>
            <StoreFilter
              store={activeStore}
              storeOptions={storeOptions}
              onStoreChange={setSelectedStore}
            />
            <div
              role="group"
              aria-label="Sort stores"
              style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}
            >
              {SORT_OPTIONS.map((option) => (
                <SortPill
                  key={option.key}
                  option={option}
                  active={sortKey === option.key}
                  onSelect={setSortKey}
                />
              ))}
            </div>
          </div>
        </header>

        <table className="hidden md:table md:table-fixed" style={TABLE_STYLE}>
          <thead>{headRow}</thead>
        </table>
      </div>

      <div className="overflow-x-auto md:overflow-visible">
        <table className="md:table-fixed" style={TABLE_STYLE}>
          {/* Phones only: headings travel with the rows (nothing is pinned). */}
          <thead className="md:hidden">{headRow}</thead>
          <tbody>
            {sorted.map((store) => (
              <StoreRow key={store.name} store={store} />
            ))}
          </tbody>
        </table>
      </div>

      <footer style={{ padding: '16px 24px 20px', borderTop: `1px solid ${RULE}` }}>
        <CoverageNote coverage={coverage} />
        <p style={{ ...NOTE_STYLE, marginTop: '10px' }}>{COMPARABLE_NOTE}</p>
      </footer>
    </section>
  );
}
