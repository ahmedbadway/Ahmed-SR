// Every position on the rooftop scene, in percent of the artwork. The values
// were measured on the 1360x768 reference export, and because they are
// percentages they keep working when a bigger export (a 4K scene, say)
// replaces the files in public/hero: run `npm run images:hero` and nothing in
// this file changes.
//
// Rule: the scene image and the three cutouts share ONE container (the stage)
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

// The three objects, bottom to top in hit order. `box` is the invisible hit
// area (percent of the scene: x, y, w, h); every box is centred on its object
// and never smaller than 44px, which matters for the phone (about 35x10px on a
// 375px screen). `label` is where the hover label sits (percent of the scene)
// and whether it hangs above or below that point.
export const OBJECTS = [
  {
    id: 'me',
    route: '/about',
    labelKey: 'scene.me',
    box: { x: 14, y: 25.6, w: 46, h: 74.4 },
    label: { x: 32, y: 22, side: 'above' },
  },
  {
    id: 'laptop',
    route: '/work',
    labelKey: 'scene.laptop',
    box: { x: 61, y: 58.5, w: 20.5, h: 25.5 },
    label: { x: 75, y: 56.5, side: 'above' },
  },
  {
    id: 'phone',
    route: '/contact',
    labelKey: 'scene.phone',
    box: { x: 74.8, y: 79.8, w: 7, h: 3.6 },
    label: { x: 78.3, y: 85, side: 'below' },
  },
];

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
