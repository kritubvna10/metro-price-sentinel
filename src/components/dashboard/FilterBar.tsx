import { useState } from 'react';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { BASKET_OPTIONS } from './basketOptions';
import {
  PAPER,
  SHEET,
  INK,
  INK_MUTED,
  RULE,
  SANS,
  FOCUS_RING,
} from '../../theme/tokens';

export type FilterKey = 'city' | 'basket' | 'chain';

export interface FilterBarProps {
  city: string;
  basket: string;
  chain: string;
  /** City options derived from the loaded data, including a leading "All". */
  cityOptions: readonly string[];
  /** Chain options derived from the loaded data, including a leading "All". */
  chainOptions: readonly string[];
  onChange: (key: FilterKey, value: string) => void;
  onReset: () => void;
}

interface FilterPillProps {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}

function FilterPill({ label, value, options, onChange }: FilterPillProps): React.JSX.Element {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const active = hovered || focused;

  return (
    <label
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '5px',
        backgroundColor: active ? SHEET : PAPER,
        border: `1px solid ${active ? INK : RULE}`,
        borderRadius: '0px',
        padding: '10px 14px',
        cursor: 'pointer',
        boxShadow: focused ? FOCUS_RING : 'none',
        transition: 'background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease',
      }}
    >
      <span
        style={{
          fontFamily: SANS,
          fontSize: '12px',
          fontWeight: 600,
          color: INK_MUTED,
        }}
      >
        {label}
      </span>

      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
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
            fontSize: '15px',
            fontWeight: 600,
            color: INK,
            cursor: 'pointer',
            width: '100%',
            paddingRight: '22px',
          }}
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          color={INK_MUTED}
          style={{ position: 'absolute', right: 0, pointerEvents: 'none' }}
        />
      </div>
    </label>
  );
}

interface FilterConfig {
  key: FilterKey;
  label: string;
  value: string;
  options: readonly string[];
}

function ResetButton({ onReset }: { onReset: () => void }): React.JSX.Element {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      type="button"
      onClick={onReset}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        fontFamily: SANS,
        fontSize: '14px',
        fontWeight: 600,
        color: INK_MUTED,
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        padding: '0 8px',
        textDecoration: hovered ? 'underline' : 'none',
        textUnderlineOffset: '3px',
      }}
    >
      Reset
    </button>
  );
}

/** Bottom sheet that slides up from the screen edge on mobile. */
function FilterDrawer({
  open,
  activeCount,
  configs,
  onChange,
  onReset,
  onClose,
}: {
  open: boolean;
  activeCount: number;
  configs: FilterConfig[];
  onChange: (key: FilterKey, value: string) => void;
  onReset: () => void;
  onClose: () => void;
}): React.JSX.Element {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={onClose}
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: 'rgba(28,27,24,0.45)',
            }}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Filter results"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              maxHeight: '85vh',
              overflowY: 'auto',
              backgroundColor: SHEET,
              borderRadius: '0px',
              borderTop: `2px solid ${INK}`,
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <header className="flex items-center justify-between">
              <h2
                style={{
                  fontFamily: SANS,
                  fontSize: '17px',
                  fontWeight: 700,
                  color: INK,
                }}
              >
                Filter results
                {activeCount > 0 ? ` · ${activeCount} active` : ''}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close filters"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '36px',
                  height: '36px',
                  borderRadius: '0px',
                  border: `1px solid ${RULE}`,
                  background: PAPER,
                  color: INK,
                  cursor: 'pointer',
                }}
              >
                <X size={18} />
              </button>
            </header>

            <div className="grid grid-cols-1 gap-3">
              {configs.map((config) => (
                <FilterPill
                  key={config.key}
                  label={config.label}
                  value={config.value}
                  options={config.options}
                  onChange={(value) => onChange(config.key, value)}
                />
              ))}
            </div>

            <div className="flex items-center justify-between">
              <ResetButton onReset={onReset} />
              <button
                type="button"
                onClick={onClose}
                style={{
                  fontFamily: SANS,
                  fontSize: '15px',
                  fontWeight: 600,
                  color: PAPER,
                  backgroundColor: INK,
                  border: 'none',
                  borderRadius: '0px',
                  padding: '12px 24px',
                  cursor: 'pointer',
                }}
              >
                Show results
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default function FilterBar({
  city,
  basket,
  chain,
  cityOptions,
  chainOptions,
  onChange,
  onReset,
}: FilterBarProps): React.JSX.Element {
  const [drawerOpen, setDrawerOpen] = useState(false);

  // The per-store filter lives in the Store-level results section, not here, so
  // people land on the full set of stores for a City / Basket / Chain selection
  // instead of having to hunt for one specific store up front.
  const configs: FilterConfig[] = [
    { key: 'city', label: 'City', value: city, options: cityOptions },
    { key: 'basket', label: 'Household Basket', value: basket, options: BASKET_OPTIONS },
    { key: 'chain', label: 'Chain', value: chain, options: chainOptions },
  ];

  const activeCount = configs.filter((config) => config.value !== 'All').length;

  return (
    <section
      className="sticky top-4 z-20"
      style={{
        backgroundColor: SHEET,
        borderRadius: '0px',
        border: `1px solid ${RULE}`,
        padding: '16px',
      }}
    >
      {/* Desktop / tablet: filters laid out inline. */}
      <div className="hidden gap-4 md:flex md:flex-row md:items-stretch">
        <div className="grid flex-1 grid-cols-3 gap-3">
          {configs.map((config) => (
            <FilterPill
              key={config.key}
              label={config.label}
              value={config.value}
              options={config.options}
              onChange={(value) => onChange(config.key, value)}
            />
          ))}
        </div>

        <div className="flex items-stretch">
          <ResetButton onReset={onReset} />
        </div>
      </div>

      {/* Mobile: a single trigger that opens the filter drawer. */}
      <button
        type="button"
        onClick={() => setDrawerOpen(true)}
        className="flex w-full items-center justify-center md:hidden"
        style={{
          gap: '10px',
          fontFamily: SANS,
          fontSize: '15px',
          fontWeight: 600,
          color: INK,
          backgroundColor: PAPER,
          border: `1px solid ${RULE}`,
          borderRadius: '0px',
          padding: '14px 16px',
          cursor: 'pointer',
        }}
      >
        <SlidersHorizontal size={16} color={INK_MUTED} />
        Filter results
        {activeCount > 0 ? ` · ${activeCount} active` : ''}
      </button>

      <FilterDrawer
        open={drawerOpen}
        activeCount={activeCount}
        configs={configs}
        onChange={onChange}
        onReset={onReset}
        onClose={() => setDrawerOpen(false)}
      />
    </section>
  );
}
