import { Buildings, FirstAid, ForkKnife, ImageSquare, ShoppingBag } from '@phosphor-icons/react';

// The tea page (components/tea): three questions, five answers each, and
// what each answer puts in the glass. Labels are translation keys
// (tea.<question>.<id> in i18n/translations.js); the ids go into the
// WhatsApp message.
//
//   type   dry tea falls into the glass       (an icon on each bubble)
//   size   that many sugar cubes drop in       (1 to 5 cubes)
//   style  mint, hot water, a stir: the tea    (the two colours of the style)

export const QUESTIONS = ['type', 'size', 'style'];

const TYPES = [
  { id: 'portfolio', Icon: ImageSquare },
  { id: 'clinic', Icon: FirstAid },
  { id: 'shop', Icon: ShoppingBag },
  { id: 'restaurant', Icon: ForkKnife },
  { id: 'company', Icon: Buildings },
];

// `cubes` is how many sugar cubes drop into the glass.
const SIZES = [
  { id: '1', cubes: 1 },
  { id: '2-3', cubes: 2 },
  { id: '4-6', cubes: 3 },
  { id: '7-10', cubes: 4 },
  { id: '10+', cubes: 5 },
];

// Two-tone styles for the visitor's own website. These colours are content
// (what the visitor picks for THEIR site), not the portfolio's design tokens,
// so they live here as data: [main, accent]. TeaMark.jsx hands them to the
// CSS as custom properties.
const STYLES = [
  { id: 'black-white', colors: ['oklch(0.191 0 0)', 'oklch(0.953 0.01 87.5)'] },
  { id: 'black-gold', colors: ['oklch(0.191 0 0)', 'oklch(0.753 0.127 84.9)'] },
  { id: 'cream-brown', colors: ['oklch(0.922 0.03 83.6)', 'oklch(0.439 0.061 60.5)'] },
  { id: 'navy-silver', colors: ['oklch(0.289 0.062 263.9)', 'oklch(0.85 0.012 259.8)'] },
  { id: 'olive-beige', colors: ['oklch(0.483 0.054 118.9)', 'oklch(0.896 0.034 88.1)'] },
];

export const OPTIONS = { type: TYPES, size: SIZES, style: STYLES };

// A link can arrive with the website type already in the glass
// (#/build?type=clinic), for Ahmed to send to a client. Older links used
// the studio's ids; the ones that still have a match keep working.
const TYPE_ALIASES = { ecommerce: 'shop' };

export function typeFromLink() {
  if (typeof window === 'undefined') return null;
  const query = window.location.hash.split('?')[1];
  if (!query) return null;
  const raw = new URLSearchParams(query).get('type');
  const id = TYPE_ALIASES[raw] ?? raw;
  return TYPES.some((option) => option.id === id) ? id : null;
}
