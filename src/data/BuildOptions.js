import {
  Browsers,
  Storefront,
  Heartbeat,
  Rocket,
  ForkKnife,
  ChartLineUp,
} from '@phosphor-icons/react';

// Options for the Build Your Design brief. Labels are translation keys; the
// ids go into the preview and the WhatsApp brief.

export const STEPS = ['type', 'look', 'size', 'extras', 'review'];

export const PROJECT_TYPES = [
  { id: 'portfolio', key: 'type.portfolio', Icon: Browsers },
  { id: 'clinic', key: 'type.clinic', Icon: Heartbeat },
  { id: 'ecommerce', key: 'type.ecommerce', Icon: Storefront },
  { id: 'landing', key: 'type.landing', Icon: Rocket },
  { id: 'restaurant', key: 'type.restaurant', Icon: ForkKnife },
  { id: 'saas', key: 'type.saas', Icon: ChartLineUp },
];

// Each vibe also restyles the live preview (corners and type), see .pv in
// index.css.
export const VIBES = [
  { id: 'minimal', key: 'style.minimal' },
  { id: 'luxury', key: 'style.luxury' },
  { id: 'bold', key: 'style.bold' },
  { id: 'soft', key: 'style.soft' },
  { id: 'editorial', key: 'style.editorial' },
];

// Palette swatches are the colors the visitor picks for THEIR project:
// content, not the portfolio's design tokens, so they live here as data.
// Order: [background, secondary, accent, light text].
export const PALETTES = [
  { id: 'champagne', key: 'palette.champagne', swatches: ['#0b0c11', '#1a1c24', '#e8b84d', '#f6db8e'] },
  { id: 'clinical', key: 'palette.clinical', swatches: ['#0e1419', '#0ea5a5', '#5eead4', '#eafaf8'] },
  { id: 'rose', key: 'palette.rose', swatches: ['#150f12', '#b76e79', '#e8c0c0', '#faf3f2'] },
  { id: 'mono', key: 'palette.mono', swatches: ['#0a0a0a', '#2a2a2a', '#ff5a3c', '#f5f5f5'] },
  { id: 'ocean', key: 'palette.ocean', swatches: ['#0a0f1f', '#1e3a8a', '#38bdf8', '#e0f2fe'] },
  { id: 'sand', key: 'palette.sand', swatches: ['#1a1512', '#c26b3e', '#e0b088', '#f7efe6'] },
  { id: 'verdant', key: 'palette.verdant', swatches: ['#0c1512', '#0f766e', '#34d399', '#ecfdf5'] },
  { id: 'violet', key: 'palette.violet', swatches: ['#120f1a', '#6d28d9', '#a78bfa', '#f5f3ff'] },
];

export const SIZES = [
  { id: 'small', key: 'size.small' },
  { id: 'medium', key: 'size.medium' },
  { id: 'large', key: 'size.large' },
];

export const TIMELINES = [
  { id: 'rush', key: 'time.rush' },
  { id: 'standard', key: 'time.standard' },
  { id: 'flexible', key: 'time.flexible' },
];

// Arabic + English, light + dark and mobile layouts are in every site, so
// they are not offered here (see build.includedList).
export const EXTRAS = [
  { id: 'motion', key: 'extra.motion' },
  { id: 'form', key: 'extra.form' },
  { id: 'store', key: 'extra.store' },
  { id: 'booking', key: 'extra.booking' },
  { id: 'cms', key: 'extra.cms' },
  { id: 'seo', key: 'extra.seo' },
];

export const DEFAULT_PALETTE = 'champagne';
export const DEFAULT_TIMELINE = 'standard';
