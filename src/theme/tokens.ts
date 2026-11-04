/**
 * Print-inspired design tokens for the dashboard redesign.
 *
 * Identity: black ink on newsprint — a civic grocery-price *bulletin*, not a
 * SaaS dashboard. The single deliberate rule of this palette is that the ONLY
 * hues on the page are the green/red cheaper–pricier price signal. Every
 * neutral is ink or paper; there is no third "brand" accent (the old orange is
 * gone). Reserving colour for the signal is what keeps it meaningful instead of
 * decorative.
 */

// ── Paper & ink ────────────────────────────────────────────────────────────
export const PAPER = '#F3EFE6'; // page background — warm, low-chroma newsprint
export const SHEET = '#FAF8F2'; // raised data surfaces (tables, panels)
export const INK = '#1C1B18'; // primary text, nameplate, buttons, chart bars
export const INK_MUTED = '#6E6A60'; // secondary text, labels, captions
export const RULE = '#D8D0BF'; // hairline rules on paper
export const RULE_INK = '#1C1B18'; // heavy masthead / table-head rules

// ── Price signal — the only colour in the system ───────────────────────────
export const CHEAPER = '#2E6B4F'; // green — cheaper store
export const CHEAPER_BG = '#E6EEE7';
export const PRICIER = '#B23A2E'; // red — pricier store
export const PRICIER_BG = '#F4E6E1';
/** Deeper pricier red for small text links such as "Hide table" (7.7:1 on SHEET). */
export const PRICIER_DEEP = '#8F2D24';

// ── Type tiers: serif headlines · gothic body · monospace figures ──────────
export const SERIF = "'Fraunces', 'Times New Roman', serif";
export const SANS = "'Inter', system-ui, sans-serif";
export const MONO = "'DM Mono', ui-monospace, monospace";

/** Visible keyboard-focus ring, tinted ink rather than the old browser blue. */
export const FOCUS_RING = '0 0 0 3px rgba(28,27,24,0.28)';
