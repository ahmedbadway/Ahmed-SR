// Every position on the tea page (components/tea) and the glass pictures it
// uses. Positions inside the glass are fractions of the glass picture (x of
// its width, y of its height), measured on the 565x555 pictures in
// public/tea, which are mirrored so the handle is on the left, like the glass
// on the rooftop (see scripts/BuildTeaImages.mjs). Positions on the screen
// come from teaLayout(), in CSS px.
import teaImages from './TeaImages.json';

// Optional chaining keeps this importable from plain Node scripts.
const base = import.meta.env?.BASE_URL ?? '/';

// One picture per state of the glass, all the same size, the glass always in
// the same place: each step only adds what it puts in.
export const LEVELS = ['empty', 'tea', 'sugar', 'mint', 'full'];
export const GLASS_SRC = Object.fromEntries(LEVELS.map((level) => [level, `${base}tea/glass-${level}.webp`]));
export const CUBE_SRC = `${base}tea/sugar-cube.webp`;
export const SPOON_SRC = `${base}tea/spoon.webp`;
export const GLASS_RATIO = 565 / 555;

// The glass painted on the rooftop, cut out of the scene, and where it sits
// on the scene (percent of the scene, from TeaImages.json): it lifts off the
// table and becomes the glass of the tea page.
export const HERO_GLASS_SRC = `${base}tea/hero-glass.webp`;
export const HERO_GLASS_BOX = teaImages.heroGlass;

// Inside the glass picture.
export const GLASS = {
  // The glass with its saucer, edge to edge: what has to land exactly on the
  // rooftop's glass when the page opens and closes.
  body: { x0: 25 / 565, x1: 528 / 565, y0: 38 / 555, y1: 543 / 555 },
  // The point of the picture that sits on the middle of the orbit.
  anchor: [280 / 565, 290 / 555],
  // The middle of the mouth, where everything falls in.
  mouth: 285 / 565,
  // The finished tea: from its bottom up to the surface.
  teaBottom: 470 / 555,
  teaTop: 58 / 555,
  surface: 66 / 555,
};

// Where a chosen bubble flies: just above the mouth (the tea and the sugar
// fall in from there), or into the glass (the style melts into the tea).
export const INTO = { rim: [280 / 565, -30 / 555], inside: [280 / 565, 200 / 555] };

// Dry tea: where the leaves come from (above the picture) and where they
// settle on the bottom of the glass.
export const LEAVES = { count: 26, fromSpread: 30 / 565, toSpread: 110 / 565, fromY: -40 / 555, toY: 445 / 555 };

// Sugar: the size of a cube, and where each cube lands (x, y, turn in deg),
// in the order they drop. The first three land where the sugar picture has
// its cubes; more cubes land on top of them.
export const CUBE_SIZE = 60 / 565;
export const CUBE_SPOTS = [
  [327 / 565, 365 / 555, 8],
  [240 / 565, 385 / 555, -12],
  [269 / 565, 322 / 555, 20],
  [300 / 565, 300 / 555, -6],
  [262 / 565, 290 / 555, 14],
];

// The spoon: its size (a fraction of the glass width), the point it turns
// around (the bowl, a fraction of the spoon picture), where the bowl rests in
// the tea, and the strokes of the stir (bowl x, turn in deg). The spoon is
// not mirrored: it leans in from the upper right, away from the handle.
export const SPOON = {
  width: 0.7,
  pivot: [110 / 582, 390 / 483],
  rest: [283 / 565, 318 / 555],
  angle: -32,
  from: [330 / 565, -260 / 555],
  strokes: [
    [259 / 565, -28],
    [307 / 565, -36],
    [261 / 565, -29],
    [304 / 565, -35],
    [283 / 565, -32],
  ],
};

// --- the screen -------------------------------------------------------------

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Room kept for the question at the top of the screen (CSS px).
const TITLE_SPACE = { wide: 100, tall: 112 };
// The picked circles (smaller on short screens), and the label under each
// one with its gaps.
const PICK = { wide: 56, short: 46, tall: 50 };
const PICK_LABEL = 31;
// The hint over the picked circles keeps this far from the screen's edges,
// and is about this wide in both languages: near an edge it moves in (rather
// than wrap) to stay on one line.
const EDGE = 12;
const HINT_W = 200;
// The WhatsApp button, and the room under it on tall screens (the home bar).
const SEND_H = 54;
const SEND_FOOT = 39;
// Tall screens: the least room between the lowest bubble of the orbit and the
// picked circles, and between their labels and the WhatsApp button.
const ORBIT_GAP = 16;
const SEND_GAP = 8;

// Where everything sits on a w x h screen. Two shapes:
//   wide  the bubbles orbit the glass in a wide ellipse; the picked circles
//         stand in a column on the side the reading starts from, and the
//         WhatsApp button sits under the glass (beside it on short screens).
//   tall  the orbit is taller than wide; the picked circles sit in a row
//         under it and the WhatsApp button at the bottom, in thumb reach.
// `glass` is the width of the glass picture; the orbit and the bubbles scale
// with it. `dir` is 1 left-to-right and -1 in Arabic: the layout around the
// glass follows the reading direction, the glass itself never mirrors. The
// WhatsApp button only shows while no bubbles orbit, so it may sit on the
// orbit. The hint's point is the middle of its bottom edge: a hint too wide
// for its room (max) wraps upwards.
export function teaLayout(w, h, rtl) {
  const dir = rtl ? -1 : 1;
  const cx = w / 2;

  if (w / h < 0.9) {
    const pick = PICK.tall;
    const chip = clamp(w * 0.19, 66, 84);
    // Top to bottom: the question, the orbit (1.64 glasses tall, plus a
    // bubble), the picked circles and their labels, the WhatsApp button.
    const room = h - TITLE_SPACE.tall - 4 - chip - ORBIT_GAP - pick - PICK_LABEL - SEND_GAP - SEND_H - SEND_FOOT;
    const glass = Math.min(w * 0.66, h * 0.31, room / 1.64);
    const rx = Math.min(glass * 0.62, w / 2 - chip / 2 - 10);
    const ry = glass * 0.82;
    const cy = Math.max(h * 0.43, TITLE_SPACE.tall + 4 + ry + chip / 2);
    const pickY = Math.max(h * 0.755, cy + ry + chip / 2 + ORBIT_GAP + pick / 2);
    const gap = Math.min(96, (w - 32) / 3);
    return {
      tall: true,
      dir,
      cx,
      cy,
      glass,
      rx,
      ry,
      chip,
      pick,
      picks: [-1, 0, 1].map((i) => ({ x: cx + dir * i * gap, y: pickY })),
      hint: { x: cx, y: pickY - pick / 2 - 13, max: w - 2 * EDGE },
      send: {
        x: cx,
        y: Math.max(h - SEND_FOOT - SEND_H / 2, pickY + pick / 2 + PICK_LABEL + SEND_GAP + SEND_H / 2),
      },
    };
  }

  const short = h < 480;
  const pick = short ? PICK.short : PICK.wide;
  const chip0 = 92; // a full-size bubble, to size the glass
  const glass = Math.min(h * 0.56, w * 0.32, (h - TITLE_SPACE.wide - 16 - chip0) / 1.18);
  const chip = clamp(glass * 0.23, 72, 96);
  const rx = glass * 0.79;
  const ry = glass * 0.59;
  const cy = Math.max(h * 0.53, TITLE_SPACE.wide + 4 + ry + chip / 2);
  // The column of picked circles, outside the orbit but never closer than
  // 60px to the edge of the screen (their labels are wider than they are),
  // and never so tight that a label runs into the circle under it.
  const side = Math.min(rx + chip / 2 + 100, cx - 60);
  const step = clamp((h - TITLE_SPACE.wide - 40) / 3, pick + PICK_LABEL + 4, 96);
  const picks = [-1, 0, 1].map((i) => ({ x: cx - dir * side, y: cy + i * step }));
  const hintX = clamp(picks[0].x, EDGE + HINT_W / 2, w - EDGE - HINT_W / 2);
  let send = { x: cx, y: Math.min(cy + ry + chip / 2 + 2, h - 44) };
  if (short) {
    // No room under the glass: beside it, in the middle of the room between
    // the glass and the edge of the screen, across from the picked circles.
    const box = glassBox({ cx, cy, glass });
    const edge = box.x + (dir > 0 ? GLASS.body.x1 : GLASS.body.x0) * glass;
    send = { x: dir > 0 ? (edge + w) / 2 : edge / 2, y: cy };
  }
  return {
    tall: false,
    dir,
    cx,
    cy,
    glass,
    rx,
    ry,
    chip,
    pick,
    picks,
    hint: { x: hintX, y: picks[0].y - pick / 2 - 25, max: 2 * Math.min(hintX, w - hintX) - 2 * EDGE },
    send,
  };
}

// The glass picture on the screen (CSS px), and a point of it given as
// fractions of the picture.
export function glassBox(layout) {
  const w = layout.glass;
  const h = w / GLASS_RATIO;
  return { x: layout.cx - GLASS.anchor[0] * w, y: layout.cy - GLASS.anchor[1] * h, w, h };
}

export function glassPoint(layout, [fx, fy]) {
  const box = glassBox(layout);
  return { x: box.x + fx * box.w, y: box.y + fy * box.h };
}

// Where a bubble is on the orbit at `angle` degrees (0 is the top, then
// clockwise in left-to-right reading and anticlockwise in Arabic).
export function orbitPoint(layout, angle) {
  const a = ((angle - 90) * Math.PI) / 180;
  return { x: layout.cx + layout.dir * layout.rx * Math.cos(a), y: layout.cy + layout.ry * Math.sin(a) };
}
