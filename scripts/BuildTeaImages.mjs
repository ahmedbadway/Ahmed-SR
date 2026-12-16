// Tea page images: public/tea/*.png -> WebP, plus the two pieces the tea
// glass needs from the rooftop scene. Run with `npm run images:tea`.
//
// 1. The glass, one picture per step of the tea page (components/tea), all
//    the same size with the glass in exactly the same place, on a
//    transparent background:
//      glass-empty.png   the empty glass on its saucer
//      glass-tea.png     + dry tea         (the website type)
//      glass-sugar.png   + sugar cubes     (the size)
//      glass-mint.png    + a mint sprig    (the style)
//      glass-full.png    + hot water: the finished tea
//    and two loose pieces: sugar-cube.png and spoon.png.
//    Each becomes a WebP with alpha and the PNG is deleted, like
//    scripts/BuildHeroImages.mjs does. Only the files that are there get
//    converted, so one picture can be replaced on its own.
//    The glass pictures were generated with the handle on the right, and the
//    glass painted on the rooftop has it on the left. The glass lifts off the
//    table and becomes this one, so it is mirrored (MIRROR) to match. A new
//    picture that already has its handle on the left: set MIRROR to false.
//    Every position in src/data/TeaGeometry.js is a percentage of these
//    pictures, mirrored.
//
// 2. From the rooftop scene in public/hero (BuildHeroImages.mjs makes it):
//      public/tea/hero-glass.webp  the tea glass as painted on the scene, cut
//                                  out with the hero-tea mask. It flies off
//                                  the table when the tea page opens.
//      public/tea/hero-table.webp  the table under the glass, without it: a
//                                  small patch that covers the painted glass
//                                  while the glass is off the table.
//      src/data/TeaImages.json     where both sit on the scene, in percent of
//                                  the scene.
//    Run this again after `npm run images:hero`, so they match a new scene.
import { readFile, writeFile, unlink, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const TEA_DIR = path.resolve('public/tea');
const HERO_DIR = path.resolve('public/hero');
const MANIFEST_PATH = path.resolve('src/data/TeaImages.json');
const HERO_MANIFEST_PATH = path.resolve('src/data/HeroImages.json');

const GLASS = ['glass-empty', 'glass-tea', 'glass-sugar', 'glass-mint', 'glass-full'];
const PIECES = ['sugar-cube', 'spoon'];
const MIRROR = true;

// Mask tuning, in px at the 1360px reference width (scaled for bigger scenes).
const LOW = 24; // mask alpha under this is not the glass
const GROW = 3; // the hole covers the glass plus this much (its soft edge and glow)
const FEATHER = 1.2; // soft edge of the patch and the cut-out
const PAD = 2; // transparent margin around the cut-out and the patch
const SMOOTH = 24; // smoothing passes over the filled hole

const kb = (bytes) => `${(bytes / 1024).toFixed(1)}KB`;

async function report(file) {
  const { size } = await stat(file);
  console.log(`  ${path.relative(process.cwd(), file).padEnd(34)} ${kb(size).padStart(8)}`);
}

// --- 1. glass pictures -------------------------------------------------------

async function convertTeaPictures() {
  for (const name of [...GLASS, ...PIECES]) {
    const src = path.join(TEA_DIR, `${name}.png`);
    if (!existsSync(src)) continue;
    const out = path.join(TEA_DIR, `${name}.webp`);
    let image = sharp(src).ensureAlpha();
    if (MIRROR && GLASS.includes(name)) image = image.flop();
    await image.webp({ quality: 88, alphaQuality: 90, effort: 6 }).toFile(out);
    await unlink(src);
    await report(out);
  }
}

// --- 2. the glass on the scene ----------------------------------------------

// Square max filter of radius r over a 0/1 mask.
function grow(mask, w, h, r) {
  const pass = (src, horizontal) => {
    const out = new Uint8Array(src.length);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let v = 0;
        for (let d = -r; d <= r && !v; d++) {
          const xx = horizontal ? x + d : x;
          const yy = horizontal ? y : y + d;
          if (xx >= 0 && yy >= 0 && xx < w && yy < h) v = src[yy * w + xx];
        }
        out[y * w + x] = v;
      }
    }
    return out;
  };
  return pass(pass(mask, true), false);
}

// Smallest box around the set pixels of a 0/1 mask, or null.
function boundsOf(mask, w, h) {
  const box = { x0: w, y0: h, x1: -1, y1: -1 };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      box.x0 = Math.min(box.x0, x);
      box.x1 = Math.max(box.x1, x);
      box.y0 = Math.min(box.y0, y);
      box.y1 = Math.max(box.y1, y);
    }
  }
  return box.x1 < 0 ? null : box;
}

// Fills the hole row by row: each run of hole pixels becomes a straight blend
// from the pixel left of it to the pixel right of it. The table edge, the wall
// edge and the wood grain under the glass all run sideways, so they carry on
// through the hole. A few smoothing passes then soften the seams between rows.
function fillHole(rgb, hole, w, h, box) {
  const at = (x, y) => (y * w + x) * 3;
  for (let y = box.y0; y <= box.y1; y++) {
    let x = box.x0;
    while (x <= box.x1) {
      if (!hole[y * w + x]) {
        x++;
        continue;
      }
      const start = x;
      while (x <= box.x1 && hole[y * w + x]) x++;
      const left = Math.max(0, start - 1);
      const right = Math.min(w - 1, x);
      for (let i = start; i < x; i++) {
        const f = (i - left) / Math.max(1, right - left);
        for (let c = 0; c < 3; c++) rgb[at(i, y) + c] = rgb[at(left, y) + c] * (1 - f) + rgb[at(right, y) + c] * f;
      }
    }
  }
  for (let pass = 0; pass < SMOOTH; pass++) {
    for (let y = box.y0; y <= box.y1; y++) {
      for (let x = box.x0; x <= box.x1; x++) {
        if (!hole[y * w + x]) continue;
        for (let c = 0; c < 3; c++) {
          const sum =
            rgb[at(x - 1, y) + c] + rgb[at(x + 1, y) + c] + rgb[at(x, y - 1) + c] + rgb[at(x, y + 1) + c];
          // Mostly sideways: keep the horizontal lines the rows carried.
          rgb[at(x, y) + c] = rgb[at(x, y) + c] * 0.5 + sum * 0.125;
        }
      }
    }
  }
}

async function cutGlassFromScene() {
  const scenePath = path.join(HERO_DIR, 'hero-scene.webp');
  const { widths } = JSON.parse(await readFile(HERO_MANIFEST_PATH, 'utf8'));
  const smallest = widths[0];
  const full = widths[widths.length - 1];
  const maskPath = path.join(HERO_DIR, smallest === full ? 'hero-tea.webp' : `hero-tea-${smallest}.webp`);
  if (!existsSync(scenePath) || !existsSync(maskPath)) {
    console.log('  (no hero-scene.webp or hero-tea mask: skipped the glass on the scene)');
    return;
  }

  const scene = await sharp(scenePath).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = scene.info;
  const k = w / 1360;
  // The mask is kept at the smallest export: bring it up to the scene's size.
  const alpha = await sharp(maskPath).ensureAlpha().extractChannel(3).resize(w, h).raw().toBuffer();

  // The glass itself, and a slightly bigger hole for the patch, so no edge
  // pixel or halo of the painted glass is left on the table.
  const glassMask = new Uint8Array(w * h);
  for (let i = 0; i < glassMask.length; i++) glassMask[i] = alpha[i] >= LOW ? 1 : 0;
  const hole = grow(glassMask, w, h, Math.max(1, Math.round(GROW * k)));

  const glassBox = boundsOf(glassMask, w, h);
  const box = boundsOf(hole, w, h);
  if (!glassBox) throw new Error('images:tea: the hero-tea mask is empty');

  const soften = (mask) =>
    sharp(Buffer.from(mask.map((v) => v * 255)), { raw: { width: w, height: h, channels: 1 } })
      .blur(Math.max(0.3, FEATHER * k))
      // sharp hands a one-channel blur back as RGB: keep one channel.
      .extractChannel(0)
      .raw()
      .toBuffer();
  const holeEdge = await soften(hole);
  const glassEdge = await soften(glassMask);

  // A box around a mask, with a transparent margin for its soft edge.
  const pad = Math.round(PAD * k);
  const around = (b) => ({
    left: Math.max(0, b.x0 - pad),
    top: Math.max(0, b.y0 - pad),
    width: Math.min(w, b.x1 + pad + 1) - Math.max(0, b.x0 - pad),
    height: Math.min(h, b.y1 + pad + 1) - Math.max(0, b.y0 - pad),
  });

  // The table without the glass, only where the glass was.
  const rgb = Float32Array.from(scene.data);
  fillHole(rgb, hole, w, h, box);
  const table = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    table[i * 4] = rgb[i * 3];
    table[i * 4 + 1] = rgb[i * 3 + 1];
    table[i * 4 + 2] = rgb[i * 3 + 2];
    table[i * 4 + 3] = holeEdge[i];
  }
  const tableCrop = around(box);
  const tablePath = path.join(TEA_DIR, 'hero-table.webp');
  await sharp(table, { raw: { width: w, height: h, channels: 4 } })
    .extract(tableCrop)
    .webp({ quality: 90, alphaQuality: 100, effort: 6 })
    .toFile(tablePath);
  await report(tablePath);

  // The glass, cut out of the scene.
  const crop = around(glassBox);
  const glass = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    glass[i * 4] = scene.data[i * 3];
    glass[i * 4 + 1] = scene.data[i * 3 + 1];
    glass[i * 4 + 2] = scene.data[i * 3 + 2];
    glass[i * 4 + 3] = glassEdge[i];
  }
  const glassPath = path.join(TEA_DIR, 'hero-glass.webp');
  await sharp(glass, { raw: { width: w, height: h, channels: 4 } })
    .extract(crop)
    .webp({ quality: 92, alphaQuality: 100, effort: 6 })
    .toFile(glassPath);
  await report(glassPath);

  const percent = (v, of) => Number(((v / of) * 100).toFixed(3));
  const boxOf = (c) => ({
    x: percent(c.left, w),
    y: percent(c.top, h),
    w: percent(c.width, w),
    h: percent(c.height, h),
  });
  const manifest = { heroGlass: boxOf(crop), table: boxOf(tableCrop) };
  await writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`  ${path.relative(process.cwd(), MANIFEST_PATH)}`);
}

console.log('Tea page images');
await convertTeaPictures();
await cutGlassFromScene();
