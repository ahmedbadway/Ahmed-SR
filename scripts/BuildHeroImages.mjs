// Hero scene images: public/hero/*.png -> WebP. Run with `npm run images:hero`.
//
// Input, in public/hero/, all on the same canvas:
//   hero-scene.png   the full illustration
//   hero-me.png      cutouts that sit exactly on the scene, on the same
//   hero-laptop.png  canvas (never cropped or moved on their own)
//   hero-tea.png
//   hero-phone.png
//   hero-radio.png
// The radio is not in the original export: it was painted in with an image
// edit and only its own pixels were pasted onto the scene. A new export of
// the scene (a 4K one, say) needs the radio painted in at the same spot, on
// the wall corner, and a new hero-radio.png with it.
// Only the files that are there get converted, so one new or re-exported
// cutout can be dropped in on its own; it is checked against the frame size
// recorded in src/data/HeroImages.json. A scene in a new frame size needs all
// the cutouts with it, because the mask file names follow the frame.
//
// The scene is the only picture the page shows. The cutouts only give each
// object its shape: the glow that follows its outline, and the hole the star
// canvas keeps around the body. So every cutout becomes an alpha mask (flat
// colour, lossless WebP): a few KB, and it can never leave a visible seam
// against the scene the way a second lossy copy of the same pixels does.
//
// The cutouts' own mattes have soft, see-through patches (the right leg, the
// laptop keyboard). cleanMask() fills them: whatever the background cannot
// reach from the open edges of the canvas is part of the object.
//
// Output:
//   public/hero/hero-scene.webp      (+ -1360 copy if the source is wider)
//   public/hero/hero-<cutout>.webp   cleaned masks (me, laptop, tea, phone, radio),
//                                    1360px only (named -1360 when the source is wider)
//   public/hero/hero-avatar.webp     192px face crop for the Contact card
//   public/og.jpg                    1200x630 link preview, under 200KB
//   src/data/HeroImages.json         which widths exist (read for srcset)
// The PNG sources are deleted afterwards, like scripts/optimizeImages.mjs does.
//
// A bigger scene (for example 3840x2160) drops in the same way: every
// position in the code is a percentage of the 1360x768 reference.
import { readFile, writeFile, unlink, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const DIR = path.resolve('public/hero');
const OG_PATH = path.resolve('public/og.jpg');
const MANIFEST_PATH = path.resolve('src/data/HeroImages.json');

const REF_WIDTH = 1360; // the reference every position in SceneGeometry.js uses
const SCENE = 'hero-scene';
const CUTOUTS = ['hero-me', 'hero-laptop', 'hero-tea', 'hero-phone', 'hero-radio'];

// Avatar crop around the face, as fractions of the scene (a square box).
const AVATAR_BOX = { x: 322 / 1360, y: 186 / 768, size: 216 / 1360 };
const AVATAR_PX = 192;

const OG = { width: 1200, height: 630, maxBytes: 200 * 1024 };

// Mask cleanup tuning.
const LOW = 16; // alpha under this counts as background
const MIN_PART = 0.02; // object parts smaller than this share of the largest are specks
const SEAL_AT_REF = 5; // px at 1360 wide: outline breaks up to twice this get closed

const kb = (bytes) => `${(bytes / 1024).toFixed(1)}KB`;

async function report(file) {
  const { size } = await stat(file);
  console.log(`  ${path.relative(process.cwd(), file).padEnd(34)} ${kb(size).padStart(8)}`);
  return size;
}

// Square min/max filter of radius r, one axis at a time. Only pixels inside
// the canvas count, so an object cut by an edge is not eaten away there.
function rank(mask, w, h, r, isMax) {
  const pass = (src, horizontal) => {
    const out = new Uint8Array(src.length);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let v = isMax ? 0 : 1;
        for (let d = -r; d <= r; d++) {
          const xx = horizontal ? x + d : x;
          const yy = horizontal ? y : y + d;
          if (xx < 0 || xx >= w || yy < 0 || yy >= h) continue;
          const s = src[yy * w + xx];
          if (isMax ? s : !s) {
            v = isMax ? 1 : 0;
            break;
          }
        }
        out[y * w + x] = v;
      }
    }
    return out;
  };
  return pass(pass(mask, true), false);
}

// Closing: grow then shrink, which seals outline gaps narrower than 2r.
function seal(mask, w, h, r) {
  return r > 0 ? rank(rank(mask, w, h, r, true), w, h, r, false) : mask;
}

// Marks every pixel within one step (8 neighbours) of a set pixel.
function grow(mask, w, h) {
  const out = new Uint8Array(mask);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx >= 0 && xx < w) out[yy * w + xx] = 1;
        }
      }
    }
  }
  return out;
}

// Returns a cleaned alpha channel: the object is solid inside its outline
// (holes and see-through patches filled, specks dropped), and the outline
// keeps its original anti-aliasing for one pixel. Fully automatic: no
// per-asset coordinates, so a re-exported or bigger scene needs no edits.
function cleanMask(alpha, w, h) {
  const n = w * h;
  const solid = new Uint8Array(n);
  for (let i = 0; i < n; i++) solid[i] = alpha[i] >= LOW ? 1 : 0;
  // Close small breaks in the outline, so a see-through patch that reaches
  // the edge of the object (the shin) is still enclosed and gets filled.
  const sealed = seal(solid, w, h, Math.round((SEAL_AT_REF * w) / REF_WIDTH));

  // Edges of the canvas the object touches (the legs run off the bottom)
  // cannot seed the background: the flood would run straight into the body.
  const touches = { top: false, bottom: false, left: false, right: false };
  for (let x = 0; x < w; x++) {
    if (solid[x]) touches.top = true;
    if (solid[(h - 1) * w + x]) touches.bottom = true;
  }
  for (let y = 0; y < h; y++) {
    if (solid[y * w]) touches.left = true;
    if (solid[y * w + w - 1]) touches.right = true;
  }

  // 1. Flood the background in from the free edges, through everything
  //    outside the sealed outline. Whatever it cannot reach is the object,
  //    including small gaps the sky shows through between arm and head: the
  //    glow simply does not trace inside those loops.
  const outside = new Uint8Array(n);
  const stack = new Int32Array(n);
  let sp = 0;
  const visit = (i) => {
    if (!outside[i] && !sealed[i]) {
      outside[i] = 1;
      stack[sp++] = i;
    }
  };
  for (let x = 0; x < w; x++) {
    if (!touches.top) visit(x);
    if (!touches.bottom) visit((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    if (!touches.left) visit(y * w);
    if (!touches.right) visit(y * w + w - 1);
  }
  while (sp) {
    const i = stack[--sp];
    const x = i % w;
    if (x > 0) visit(i - 1);
    if (x < w - 1) visit(i + 1);
    if (i >= w) visit(i - w);
    if (i < n - w) visit(i + w);
  }

  // 2. Everything the background never reached is the object. Label its
  //    separate parts and drop the specks.
  const label = new Int32Array(n).fill(-1);
  const sizes = [];
  for (let start = 0; start < n; start++) {
    if (outside[start] || label[start] !== -1) continue;
    const id = sizes.length;
    let size = 0;
    label[start] = id;
    stack[(sp = 0)] = start;
    sp = 1;
    while (sp) {
      const i = stack[--sp];
      size++;
      const x = i % w;
      const next = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i >= w ? i - w : -1, i < n - w ? i + w : -1];
      for (const j of next) {
        if (j >= 0 && !outside[j] && label[j] === -1) {
          label[j] = id;
          stack[sp++] = j;
        }
      }
    }
    sizes.push(size);
  }
  const largest = Math.max(0, ...sizes);
  const inside = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (label[i] !== -1 && sizes[label[i]] >= largest * MIN_PART) inside[i] = 1;
  }
  const dropped = sizes.filter((s) => s < largest * MIN_PART).length;

  // 3. Solid inside; the one-pixel rings on both sides of the outline keep
  //    their original alpha so the edge stays anti-aliased.
  const background = new Uint8Array(n);
  for (let i = 0; i < n; i++) background[i] = inside[i] ? 0 : 1;
  const nearBackground = grow(background, w, h);
  const nearInside = grow(inside, w, h);
  const out = new Uint8Array(n);
  let filled = 0;
  for (let i = 0; i < n; i++) {
    if (inside[i]) {
      out[i] = nearBackground[i] ? alpha[i] : 255;
      if (!nearBackground[i] && alpha[i] < 250) filled++;
    } else {
      out[i] = nearInside[i] ? alpha[i] : 0;
    }
  }
  return { alpha: out, filled, dropped };
}

async function readRaw(file, channels) {
  const pipeline = sharp(file);
  const img = channels === 4 ? pipeline.ensureAlpha() : pipeline.removeAlpha();
  return img.raw().toBuffer({ resolveWithObject: true });
}

// The widths the page can pick from: the full size, plus the 1360 reference
// when the source is bigger (phones never need more).
function widthsFor(width) {
  return width > REF_WIDTH ? [REF_WIDTH, width] : [width];
}

function fileFor(name, w, fullWidth) {
  return path.join(DIR, w === fullWidth ? `${name}.webp` : `${name}-${w}.webp`);
}

async function main() {
  const scenePng = path.join(DIR, `${SCENE}.png`);
  const hasScene = existsSync(scenePng);
  const cutouts = CUTOUTS.map((name) => ({ name, file: path.join(DIR, `${name}.png`) })).filter(({ file }) =>
    existsSync(file)
  );
  if (!hasScene && cutouts.length === 0) {
    console.log('images:hero: no PNG in public/hero/, nothing to do.');
    return;
  }

  // The frame every layer must match, as last recorded.
  const recorded = existsSync(MANIFEST_PATH) ? JSON.parse(await readFile(MANIFEST_PATH, 'utf8')) : null;

  let scene = null;
  let W;
  let H;
  if (hasScene) {
    scene = await readRaw(scenePng, 3);
    ({ width: W, height: H } = scene.info);
    if (Math.abs(W / H - 1360 / 768) > 0.01) {
      throw new Error(`images:hero: ${W}x${H} is not the 1360x768 (16:9) frame the scene layout uses.`);
    }
    const newFrame = !recorded || recorded.width !== W || recorded.height !== H;
    if (newFrame && cutouts.length !== CUTOUTS.length) {
      const missing = CUTOUTS.filter((name) => !cutouts.some((c) => c.name === name)).map((name) => `${name}.png`);
      throw new Error(`images:hero: a scene in a new size needs every cutout with it. Missing: ${missing.join(', ')}`);
    }
  } else {
    if (!recorded) throw new Error('images:hero: convert hero-scene.png first; cutouts are checked against its size.');
    ({ width: W, height: H } = recorded);
  }
  const widths = widthsFor(W);
  let total = 0;
  const converting = [...(hasScene ? [SCENE] : []), ...cutouts.map(({ name }) => name)];
  console.log(`images:hero: ${W}x${H}, converting ${converting.join(', ')}`);

  // Scene: the only visible picture, lossy.
  if (scene) {
    for (const w of widths) {
      const file = fileFor(SCENE, w, W);
      await sharp(scenePng)
        .resize({ width: w })
        .webp({ quality: 80, effort: 6, smartSubsample: true })
        .toFile(file);
      total += await report(file);
    }
  }

  // Cutouts: cleaned alpha masks, black, lossless.
  let meAlpha = null;
  for (const { name, file: source } of cutouts) {
    const cut = await readRaw(source, 4);
    if (cut.info.width !== W || cut.info.height !== H) {
      throw new Error(`images:hero: ${name}.png is ${cut.info.width}x${cut.info.height}; it must match the scene (${W}x${H}).`);
    }
    const alpha = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) alpha[i] = cut.data[i * 4 + 3];
    const cleaned = cleanMask(alpha, W, H);
    if (name === 'hero-me') meAlpha = cleaned.alpha;
    console.log(`  ${name}: filled ${cleaned.filled} see-through px, dropped ${cleaned.dropped} speck(s)`);

    const rgba = Buffer.alloc(W * H * 4); // black, alpha only
    for (let i = 0; i < W * H; i++) rgba[i * 4 + 3] = cleaned.alpha[i];
    // Masks only feed a soft glow and the star cut-out, so the smallest width
    // is enough at any screen size (see maskLayer in SceneGeometry.js).
    for (const w of widths.slice(0, 1)) {
      const file = fileFor(name, w, W);
      await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
        .resize({ width: w })
        .webp({ lossless: true, effort: 6 })
        .toFile(file);
      total += await report(file);
    }
  }

  // Avatar: the face, cut from the scene with the cleaned "me" mask. It needs
  // both files; otherwise the current avatar stays.
  if (scene && meAlpha) {
    const left = Math.round(AVATAR_BOX.x * W);
    const top = Math.round(AVATAR_BOX.y * H);
    const size = Math.round(AVATAR_BOX.size * W);
    const rgba = Buffer.alloc(W * H * 4);
    for (let i = 0; i < W * H; i++) {
      rgba[i * 4] = scene.data[i * 3];
      rgba[i * 4 + 1] = scene.data[i * 3 + 1];
      rgba[i * 4 + 2] = scene.data[i * 3 + 2];
      rgba[i * 4 + 3] = meAlpha[i];
    }
    const file = path.join(DIR, 'hero-avatar.webp');
    await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
      .extract({ left, top, width: size, height: size })
      .resize(AVATAR_PX, AVATAR_PX)
      .webp({ quality: 82, alphaQuality: 90, effort: 6 })
      .toFile(file);
    total += await report(file);
  } else if (scene || meAlpha) {
    console.log('  hero-avatar.webp kept: rebuilding it needs hero-scene.png and hero-me.png together');
  }

  // Link preview: the whole width (me, laptop, pyramids), trimmed from the
  // top sky to 1200x630, as JPEG (WebP previews still fail in some apps).
  if (scene) {
    const cropH = Math.round((W * OG.height) / OG.width);
    const pipeline = sharp(scenePng).extract({ left: 0, top: H - cropH, width: W, height: cropH }).resize(OG.width, OG.height);
    let quality = 86;
    let buffer = await pipeline.clone().jpeg({ quality, mozjpeg: true }).toBuffer();
    while (buffer.length > OG.maxBytes && quality > 50) {
      quality -= 6;
      buffer = await pipeline.clone().jpeg({ quality, mozjpeg: true }).toBuffer();
    }
    await writeFile(OG_PATH, buffer);
    console.log(`  og.jpg at q${quality}`);
    await report(OG_PATH);

    const manifest = { width: W, height: H, widths };
    const next = `${JSON.stringify(manifest, null, 2)}\n`;
    if (JSON.stringify(recorded, null, 2) + '\n' !== next) await writeFile(MANIFEST_PATH, next);
  }

  const done = [...(hasScene ? [scenePng] : []), ...cutouts.map(({ file }) => file)];
  for (const file of done) await unlink(file);
  console.log(`images:hero: ${kb(total)} written (og.jpg not counted). PNG sources removed.`);
}

await main();
