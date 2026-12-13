// Every position on the rooftop scene, in percent of the artwork. The values
// were measured on the 1360x768 reference export, and because they are
// percentages they keep working when a bigger export (a 4K scene, say)
// replaces the files in public/hero: run `npm run images:hero` and nothing in
// this file changes.
//
// Rule: the scene image and the four cutouts share ONE container (the stage)
// and ONE transform. Nothing here positions a cutout on its own; the boxes
// below are only the invisible hit areas and the label anchors.
import heroImages from './HeroImages.json';

// Optional chaining keeps this importable from plain Node scripts.
const base = import.meta.env?.BASE_URL ?? '/';

// Size of the exported scene; its aspect ratio sizes the stage.
export const SCENE_WIDTH = heroImages.width;
export const SCENE_HEIGHT = heroImages.height;
export const SCENE_RATIO = heroImages.width / heroImages.height;

// Portrait screens show a 4:3 crop around the group (me, laptop, tea, phone):
// x from 11.03% to 86.32% of the scene, full height. Fraction values.
export const CROP = { x: 0.1103, w: 0.7529 };

// The laptop screen, the point the camera flies into when Work opens.
export const LAPTOP_SCREEN = { x: 74.96, y: 70.12, w: 12.57, h: 20.44 };

// Stars fade out between these heights (percent of the scene), so they never
// cross the pyramids (tip at 39.7%), the lanterns or the wall.
export const STAR_FADE = { from: 28, to: 36 };

// Portrait screens extend the sky above the picture in solid colour. The top
// of the picture melts into it over this height (percent of the scene), and
// the star canvas thins out over the same band, from its full density in the
// plain extended sky to a lighter one over the painted sky, which has its own
// stars.
export const SKY_JOIN = 18;

// The region of the scene where the head and arms rise into the starry sky.
// Only this part of the "me" mask is cut out of the star canvas each frame.
export const SKY_CUTOUT = { x: 13, y: 24, w: 36, h: 14 };

// The four objects, in the order the glow travels and Tab moves. Each one
// opens a route; `label` is where its name appears on hover and focus
// (percent of the scene) and whether it hangs above or below that point.
//
// `hit` is the invisible hit area, in percent of the scene. The areas never
// overlap, at any screen size: they only touch, and where they touch the
// higher one wins (phone over tea over laptop over me). The tea glass and the
// phone are small (about 26x23px and 35x11px on a 375px screen), so their
// areas are `small`: centred across the object, starting at its top edge, and
// never under 44px either way. Their neighbours give way instead of
// overlapping them: me ends where the tea starts, the laptop starts where the
// tea ends and stops where the phone starts. An edge is a number, { of: id,
// edge } to share another area's edge, or { max: [a, b] } for the lower or
// further right of two edges.
//
// One rectangle cannot always cover an object without overlapping a
// neighbour, so `extra` adds a second one to the same hit area: the front of
// the laptop base, left of the phone, and the knee under the tea glass.
export const OBJECTS = [
  {
    id: 'me',
    route: '/about',
    labelKey: 'scene.me',
    hit: { x0: 14, x1: { of: 'tea', edge: 'x0' }, y0: 25.6, y1: 100 },
    extra: { x0: { of: 'tea', edge: 'x0' }, x1: 63.6, y0: { max: [{ of: 'tea', edge: 'y1' }, 82.9] }, y1: 100 },
    label: { x: 32, y: 22, side: 'above' },
  },
  {
    id: 'laptop',
    route: '/work',
    labelKey: 'scene.laptop',
    hit: { x0: { of: 'tea', edge: 'x1' }, x1: 81.7, y0: 58.2, y1: { of: 'phone', edge: 'y0' } },
    extra: { x0: { of: 'tea', edge: 'x1' }, x1: { of: 'phone', edge: 'x0' }, y0: { of: 'phone', edge: 'y0' }, y1: 82.9 },
    label: { x: 75, y: 56.5, side: 'above' },
  },
  {
    id: 'tea',
    route: '/build',
    labelKey: 'scene.tea',
    hit: { small: true, cx: 61.25, w: 6.2, y0: 68.3, h: 9.3 },
    label: { x: 61.25, y: 66.3, side: 'above' },
  },
  {
    id: 'phone',
    route: '/contact',
    labelKey: 'scene.phone',
    hit: { small: true, cx: 78.35, w: 7.6, y0: 79.6, h: 4.2 },
    label: { x: 78.3, y: 85, side: 'below' },
  },
];

// Smallest hit area, in CSS px (WCAG 2.5.5 and the platform guidelines).
export const MIN_HIT = 44;

// One edge of a hit rectangle as a CSS length, in stage units
// (--stage-w / --stage-h are the stage's size, set on .scene).
function edgeOf(hit, edge) {
  const axis = edge[0] === 'x' ? 'var(--stage-w)' : 'var(--stage-h)';
  if (hit.small) {
    if (edge === 'y0') return `calc(${axis} * ${hit.y0 / 100})`;
    if (edge === 'y1') return `calc(${axis} * ${hit.y0 / 100} + max(${axis} * ${hit.h / 100}, ${MIN_HIT}px))`;
    const sign = edge === 'x0' ? '-' : '+';
    return `calc(${axis} * ${hit.cx / 100} ${sign} max(${axis} * ${hit.w / 200}, ${MIN_HIT / 2}px))`;
  }
  return resolve(hit[edge], axis);
}

function resolve(value, axis) {
  if (typeof value === 'number') return `calc(${axis} * ${value / 100})`;
  if (value.max) return `max(${value.max.map((v) => resolve(v, axis)).join(', ')})`;
  return edgeOf(OBJECTS.find((o) => o.id === value.of).hit, value.edge);
}

// Inline custom properties for one hit link: its four edges (--x0 ... --y1),
// its extra rectangle if any (--ex0 ... --ey1) and its label point (--lx,
// --ly, fractions of the stage).
export function hitStyle(obj) {
  const style = {
    '--x0': edgeOf(obj.hit, 'x0'),
    '--x1': edgeOf(obj.hit, 'x1'),
    '--y0': edgeOf(obj.hit, 'y0'),
    '--y1': edgeOf(obj.hit, 'y1'),
    '--lx': obj.label.x / 100,
    '--ly': obj.label.y / 100,
  };
  if (obj.extra) {
    style['--ex0'] = edgeOf(obj.extra, 'x0');
    style['--ex1'] = edgeOf(obj.extra, 'x1');
    style['--ey0'] = edgeOf(obj.extra, 'y0');
    style['--ey1'] = edgeOf(obj.extra, 'y1');
  }
  return style;
}

// srcset for one layer: every exported width, the full size without a suffix.
function srcSetFor(name) {
  const full = heroImages.widths[heroImages.widths.length - 1];
  return heroImages.widths
    .map((w) => `${base}hero/${w === full ? name : `${name}-${w}`}.webp ${w}w`)
    .join(', ');
}

// The stage is as wide as the screen in landscape (wider when the screen is
// taller than 16:9), and 1/0.7529 of the screen in portrait.
export const SCENE_SIZES = '(min-aspect-ratio: 16/9) 100vw, (min-aspect-ratio: 4/3) 177vh, 133vw';

export const sceneLayer = (name) => ({
  src: `${base}hero/${name}.webp`,
  srcSet: srcSetFor(name),
});

// The glow layers and the star cut-out only need a soft outline, so they
// always use the smallest export (1360px when a bigger scene exists). A 4K
// mask would cost about 33MB of GPU memory per layer for no visible gain.
export function maskLayer(name) {
  const smallest = heroImages.widths[0];
  const full = heroImages.widths[heroImages.widths.length - 1];
  return `${base}hero/${smallest === full ? name : `${name}-${smallest}`}.webp`;
}

export const avatarSrc = `${base}hero/hero-avatar.webp`;
