import { useEffect, useRef } from 'react';
import { SKY_CUTOUT, SKY_JOIN, STAR_FADE, maskLayer } from '../../data/SceneGeometry.js';

// The living sky: one canvas over the sky part of the scene (and, on portrait
// screens, the extended sky above it). Stars twinkle, the whole field turns
// very slowly around a pole below the horizon, and now and then a star
// shoots. The canvas ends at the star floor (STAR_FADE.to), and stars fade out
// over the band above it, so nothing is ever drawn over the pyramids, the
// lanterns or the wall. The head and arms are cut out of every frame with the
// "me" mask, so no star crosses them either.
//
// Cost control: devicePixelRatio is capped, frames are drawn at 30fps, and the
// loop stops while the tab is hidden, while the scene is off screen and while
// a panel covers it. Reduced motion draws one still frame.

const DPR_CAP = 1.5;
const FRAME_MS = 1000 / 30;
const PX_PER_STAR = 1400; // CSS px² per star in the plain extended sky
const PAINTED_SHARE = 0.45; // share of those stars drawn over the painted sky
const MAX_STARS = 900;
const DRIFT_PX_PER_MIN = 20; // how far the top of the sky turns in a minute
const KEEP_OUT = 28; // soft margin (px) around the title, kept free of stars
const FADE_IN_MS = 1400;
const SHOOT_EVERY = [9000, 18000]; // ms between shooting stars
const SHOOT_MS = 760;
const FIRST_SHOOT_MS = 3000; // the first one comes early, so the sky reads as alive

// The sky is the same on every visit and every resize.
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Canvas colors come from the OKLCH tokens in index.css (--star-*). Older
// canvases do not parse oklch(), so the token is converted to sRGB here.
function oklchToRgb(value) {
  const m = /oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)/i.exec(value);
  if (!m) return 'rgb(235,240,255)';
  const L = Number(m[1]) / (m[2] ? 100 : 1);
  const C = Number(m[3]);
  const h = (Number(m[4]) * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const channel = (x) => {
    const v = Math.min(1, Math.max(0, x));
    return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
  };
  const r = channel(4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s);
  const g = channel(-1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s);
  const bl = channel(-0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s);
  return `rgb(${r},${g},${bl})`;
}

function readColors(el) {
  const style = getComputedStyle(el);
  return ['--star-cool', '--star-warm', '--star-blue'].map((name) =>
    oklchToRgb(style.getPropertyValue(name))
  );
}

// Stars live in polar coordinates around a pole below the star floor, so the
// field can turn. Positions are measured upward from the floor (the canvas
// bottom), which stays fixed to the scene when a phone's toolbar resizes the
// screen.
function buildField(width, height) {
  const random = seeded(1360768);
  const pole = { x: width / 2, y: -1.2 * Math.max(width, height) };
  const margin = 0.06;
  const thetaMin = Math.atan2(-pole.y, width / 2) - margin;
  const thetaMax = Math.atan2(-pole.y, -width / 2) + margin;
  const rMin = -pole.y;
  const rMax = Math.hypot(width / 2, height - pole.y);
  const span = thetaMax - thetaMin;
  const bandArea = 0.5 * span * (rMax * rMax - rMin * rMin);
  const visibleShare = (width * height) / bandArea;
  const count = Math.min(Math.round(bandArea / PX_PER_STAR), Math.round(MAX_STARS / visibleShare));

  const stars = [];
  for (let i = 0; i < count; i += 1) {
    const roll = random();
    const bright = roll > 0.95;
    const mid = roll > 0.8;
    stars.push({
      r: Math.sqrt(random() * (rMax * rMax - rMin * rMin) + rMin * rMin),
      theta: thetaMin + random() * span,
      size: bright ? 1.5 + random() * 0.6 : mid ? 1 + random() * 0.5 : 0.5 + random() * 0.6,
      alpha: bright ? 0.9 : 0.5 + random() * 0.4,
      depth: random() > 0.8 ? 0.55 : 0.3, // how deep the twinkle dips
      speed: 0.8 + random() * 1.8,
      phase: random() * Math.PI * 2,
      color: random() > 0.85 ? 1 : random() > 0.85 ? 2 : 0,
      keep: random(), // drawn where the local density is above this
      bright,
    });
  }
  // Grouped by color, so fillStyle changes three times per frame.
  stars.sort((a, b) => a.color - b.color);
  // Speed at the top of the sky sets the angular speed of the whole field.
  const omega = DRIFT_PX_PER_MIN / 60000 / Math.hypot(width / 2, height - pole.y);
  return { stars, pole, thetaMin, span, omega, width, height };
}

export default function StarSky({ paused, reduceMotion, titleRef, stageRef }) {
  const canvasRef = useRef(null);
  const state = useRef(null);

  // Geometry, field and mask: built once, rebuilt on resize.
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const s = {
      ctx,
      colors: readColors(canvas),
      field: null,
      mask: null,
      geo: null,
      raf: 0,
      last: 0,
      elapsed: 0,
      ready: false,
      still: false,
      running: false,
      visible: true,
      shoot: null,
      nextShoot: FIRST_SHOOT_MS,
    };
    state.current = s;

    const measure = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const stageW = stage.offsetWidth;
      const stageH = stage.offsetHeight;
      const floor = STAR_FADE.to / 100;
      // Stage origin in canvas coordinates (layout values, so a running zoom
      // transform does not skew them).
      const stageTop = height - floor * stageH;
      const stageLeft = -canvas.offsetLeft;
      const geo = {
        width,
        height,
        fadeFrom: height - ((STAR_FADE.to - STAR_FADE.from) / 100) * stageH,
        // Where the picture starts, and where its join into the plain sky
        // ends (both at or above 0 when there is no extended sky).
        paintTop: stageTop,
        joinEnd: stageTop + (SKY_JOIN / 100) * stageH,
        cut: {
          sx: SKY_CUTOUT.x / 100,
          sy: SKY_CUTOUT.y / 100,
          sw: SKY_CUTOUT.w / 100,
          sh: SKY_CUTOUT.h / 100,
          dx: stageLeft + (SKY_CUTOUT.x / 100) * stageW,
          dy: stageTop + (SKY_CUTOUT.y / 100) * stageH,
          dw: (SKY_CUTOUT.w / 100) * stageW,
          dh: (SKY_CUTOUT.h / 100) * stageH,
        },
        keepOut: null,
      };
      // The title sits in the same section as the stage; layout offsets (not
      // getBoundingClientRect) keep this right while the stage is zoomed.
      const title = titleRef.current;
      if (title?.offsetWidth) {
        const cx = stage.offsetLeft + canvas.offsetLeft;
        const cy = stage.offsetTop + canvas.offsetTop;
        geo.keepOut = {
          x0: title.offsetLeft - cx,
          y0: title.offsetTop - cy,
          x1: title.offsetLeft + title.offsetWidth - cx,
          y1: title.offsetTop + title.offsetHeight - cy,
        };
      }
      s.geo = geo;
      // A height change alone (a phone toolbar) keeps the field; the floor is
      // the anchor, so the stars stay put on the scene.
      const f = s.field;
      if (!f || f.width !== width || height > f.height) s.field = buildField(width, Math.max(height, width * 0.25) * 1.2);
      if (!s.running) draw(s, s.elapsed, s.still);
    };

    const ro = new ResizeObserver(measure);
    ro.observe(canvas);
    if (titleRef.current) ro.observe(titleRef.current);
    measure();

    // The cut-out uses the same mask file the glow uses, so the browser
    // fetches it once. Stars wait for it, so they never flash over the head.
    const mask = new Image();
    mask.decoding = 'async';
    mask.src = maskLayer('hero-me');
    let cancelled = false;
    mask
      .decode()
      .then(() => {
        if (cancelled) return;
        s.mask = mask;
        s.ready = true;
        s.onReady?.();
      })
      .catch(() => {
        // Without the mask the stars still run; the fade band keeps them high.
        if (cancelled) return;
        s.ready = true;
        s.onReady?.();
      });

    return () => {
      cancelled = true;
      ro.disconnect();
      cancelAnimationFrame(s.raf);
      s.running = false;
      state.current = null;
    };
  }, [stageRef, titleRef]);

  // Start and stop the loop.
  useEffect(() => {
    const s = state.current;
    const canvas = canvasRef.current;
    if (!s || !canvas) return undefined;

    const loop = (now) => {
      s.raf = requestAnimationFrame(loop);
      if (!s.last) s.last = now;
      const delta = now - s.last;
      if (delta < FRAME_MS - 1) return;
      s.last = now;
      // A long gap (a frozen tab) must not fast-forward the sky.
      s.elapsed += Math.min(delta, 100);
      draw(s, s.elapsed);
    };

    const stop = () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.running = false;
    };
    s.still = reduceMotion;
    const start = () => {
      if (s.running || !s.ready) return;
      if (reduceMotion) {
        draw(s, s.elapsed, true);
        return;
      }
      s.running = true;
      s.last = 0;
      s.raf = requestAnimationFrame(loop);
    };
    const update = () => {
      if (!paused && s.visible && document.visibilityState === 'visible') start();
      else stop();
    };
    s.onReady = update;

    const io = new IntersectionObserver(([entry]) => {
      s.visible = entry.isIntersecting;
      update();
    });
    io.observe(canvas);
    document.addEventListener('visibilitychange', update);
    update();

    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', update);
      s.onReady = null;
      stop();
    };
  }, [paused, reduceMotion]);

  return <canvas ref={canvasRef} className="scene-stars" aria-hidden="true" />;
}

function draw(s, elapsed, still = false) {
  const { ctx, field, geo, colors } = s;
  if (!field || !geo || !s.ready) return;
  const { width, height, fadeFrom, keepOut, paintTop, joinEnd } = geo;
  ctx.clearRect(0, 0, width, height);

  // Soft start, then full strength.
  const intro = still ? 1 : Math.min(1, elapsed / FADE_IN_MS);
  const t = elapsed / 1000;
  const turn = still ? 0 : field.omega * elapsed;
  const fadeSpan = height - fadeFrom;
  let color = -1;

  for (let i = 0; i < field.stars.length; i += 1) {
    const star = field.stars[i];
    let theta = star.theta - turn - field.thetaMin;
    theta = field.thetaMin + (((theta % field.span) + field.span) % field.span);
    const x = field.pole.x + star.r * Math.cos(theta);
    const up = field.pole.y + star.r * Math.sin(theta);
    const y = height - up;
    if (x < -4 || x > width + 4 || y < -4 || y > height) continue;

    // Full density in the plain extended sky, thinning over the join to a
    // lighter share over the painted sky. Stars near the threshold fade
    // instead of popping as the sky turns.
    const share =
      y <= paintTop
        ? 1
        : y >= joinEnd
          ? PAINTED_SHARE
          : 1 - ((1 - PAINTED_SHARE) * (y - paintTop)) / (joinEnd - paintTop);
    const presence = Math.min(1, Math.max(0, (share - star.keep) / 0.06 + 0.5));
    if (presence <= 0) continue;

    let alpha = star.alpha * intro * presence;
    if (y > fadeFrom) alpha *= 1 - (y - fadeFrom) / fadeSpan;
    if (keepOut) {
      const dx = Math.max(keepOut.x0 - x, 0, x - keepOut.x1);
      const dy = Math.max(keepOut.y0 - y, 0, y - keepOut.y1);
      const d = Math.hypot(dx, dy);
      if (d < KEEP_OUT) alpha *= d / KEEP_OUT;
    }
    if (!still) alpha *= 1 - star.depth + star.depth * (0.5 + 0.5 * Math.sin(t * star.speed + star.phase));
    if (alpha <= 0.01) continue;

    if (star.color !== color) {
      color = star.color;
      ctx.fillStyle = colors[color];
    }
    ctx.globalAlpha = alpha;
    if (star.size < 0.8) {
      ctx.fillRect(x - star.size / 2, y - star.size / 2, star.size, star.size);
    } else {
      ctx.beginPath();
      ctx.arc(x, y, star.size / 2, 0, Math.PI * 2);
      ctx.fill();
      if (star.bright) {
        ctx.globalAlpha = alpha * 0.14;
        ctx.beginPath();
        ctx.arc(x, y, star.size * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  if (!still) shootingStar(s, elapsed);

  // Cut the head and arms out of everything drawn this frame.
  if (s.mask) {
    const { cut } = geo;
    const mw = s.mask.naturalWidth;
    const mh = s.mask.naturalHeight;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(s.mask, cut.sx * mw, cut.sy * mh, cut.sw * mw, cut.sh * mh, cut.dx, cut.dy, cut.dw, cut.dh);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = 1;
}

function shootingStar(s, elapsed) {
  const { ctx, geo, colors } = s;
  if (!s.shoot && elapsed >= s.nextShoot) {
    s.shoot = spawnShootingStar(geo, elapsed);
    s.nextShoot = elapsed + SHOOT_EVERY[0] + Math.random() * (SHOOT_EVERY[1] - SHOOT_EVERY[0]);
  }
  const shoot = s.shoot;
  if (!shoot) return;
  const p = (elapsed - shoot.start) / SHOOT_MS;
  if (p >= 1) {
    s.shoot = null;
    return;
  }
  const travel = 1 - (1 - p) ** 3; // ease-out: fast start, slow finish
  const hx = shoot.x + shoot.dx * shoot.dist * travel;
  const hy = shoot.y + shoot.dy * shoot.dist * travel;
  const tail = shoot.tail * Math.sin(Math.PI * Math.min(1, p * 1.4));
  const tx = hx - shoot.dx * tail;
  const ty = hy - shoot.dy * tail;
  const gradient = ctx.createLinearGradient(tx, ty, hx, hy);
  gradient.addColorStop(0, colors[0].replace('rgb(', 'rgba(').replace(')', ',0)'));
  gradient.addColorStop(1, colors[0]);
  ctx.globalAlpha = 0.85 * Math.sin(Math.PI * p);
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(hx, hy);
  ctx.stroke();
}

// A path through the upper sky that never enters the fade band or the title.
function spawnShootingStar(geo, elapsed) {
  const { width, fadeFrom, keepOut } = geo;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const dir = Math.random() > 0.5 ? 1 : -1;
    const angle = ((14 + Math.random() * 20) * Math.PI) / 180;
    const dist = Math.min(width * 0.35, 180 + Math.random() * 140);
    const dx = Math.cos(angle) * dir;
    const dy = Math.sin(angle);
    const x = width * (0.12 + Math.random() * 0.76);
    const y = fadeFrom * (0.08 + Math.random() * 0.45);
    const ex = x + dx * dist;
    const ey = y + dy * dist;
    if (ex < 0 || ex > width || ey > fadeFrom * 0.92) continue;
    if (keepOut && crossesBox({ x, y }, { x: ex, y: ey }, keepOut, KEEP_OUT)) continue;
    return { x, y, dx, dy, dist, tail: 70 + Math.random() * 60, start: elapsed };
  }
  return null;
}

function crossesBox(a, b, box, pad) {
  for (let i = 0; i <= 10; i += 1) {
    const x = a.x + ((b.x - a.x) * i) / 10;
    const y = a.y + ((b.y - a.y) * i) / 10;
    if (x > box.x0 - pad && x < box.x1 + pad && y > box.y0 - pad && y < box.y1 + pad) return true;
  }
  return false;
}
