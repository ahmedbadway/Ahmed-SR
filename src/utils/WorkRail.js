import { ZOOM_IN_MS, ZOOM_OUT_MS, ZOOM_TIMING, currentFlight } from './LaptopZoom.js';

// Work (Ahmed, 2026-12-18): the sites float in the air as wide cards, and the
// one in the middle shows behind the whole page (its own video where it has
// one, its cover where it does not). One clock moves all of it:
//
//  - the rail: a spring pulls it to the active card. Held, it follows the
//    finger (or the mouse) through a much stiffer spring; a flick carries on.
//  - the cards: they bob a little, each on its own phase, lean against the
//    rail's acceleration and wobble as they land. The ones beside the middle
//    turn away in 3D, shrink a little and dim.
//  - the backgrounds: the strongest at full strength underneath, its
//    neighbour over it at its own weight, so passing from one site to the
//    next is a true cross-fade over the whole page.
//  - the dive: the camera flies into the laptop (HeroScene), the site fades
//    onto its screen and rides the camera in until it is the page's
//    background; then the page itself comes in.
//
// Reduced motion: nothing travels. The rail snaps to a card and the cards
// fade, nothing bobs or leans, the dive and the rise become fades, and the
// videos rest on their first frame. Light still changes: the backgrounds
// still cross-fade.
//
// The engine owns the inline styles it writes (positions, opacity) and the
// dialog's data-phase; React owns the markup and the active card.

const STEP = 1 / 240;
const MAX_FRAME = 1 / 20;

const SPRING = 120;
const SPRING_DAMP = 2 * Math.sqrt(SPRING) * 0.9;
const HAND = 900;
const HAND_DAMP = 2 * Math.sqrt(HAND);

const LEAN_K = 38;
const LEAN_DAMP = 5;
const LEAN_PUSH = 0.00022;
const LEAN_SWAY = 0.35;
const LEAN_MAX = 0.22; // rad

const RISE_STAGGER = 0.06;
const RISE_TIME = 0.6;
const RISE_DROP = 70; // px
const LAND_AT = 0.55;

const SWAP_TIME = 0.3; // a new filter: the old cards fade out first
const DRAG_FROM = 6; // px before a press becomes a drag
const FLICK = 0.11; // px/ms: a faster release moves at least one card
const CARRY = 180; // ms of the release speed the rail carries on
const EDGE_GIVE = 0.35; // pulled past either end, the rail gives this much

// The dive, in seconds from the camera setting off.
const DIVE_FADE_AT = 0.1; // the site starts to show on the laptop's glass
const DIVE_FADE = 0.4;
const DIVE_OPEN_EARLY = 0.15; // just before the landing, the glass opens out
const DIVE_OPEN = 0.6; // to the whole page, as the light settles to the page's
const DIVE_WAIT = 0.25; // no camera or no site by then: the page opens without it
const DIVE_STEPS = 24; // keyframes that keep the site covering the glass
const EASE_IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';
const WHOLE_PAGE = 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)';

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const animationStart = (flight) => flight.animation.startTime;
const px = (v) => `${v.toFixed(1)}px`;

// The camera's progress at a moment of its flight, by the browser's own
// reading of its easing.
function progressAt(ms) {
  const probe = new Animation(new KeyframeEffect(null, null, ZOOM_TIMING));
  probe.currentTime = ms;
  return probe.effect.getComputedTiming().progress ?? 1;
}
const easeOut = (p) => 1 - (1 - p) ** 3;
const easeInOut = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);

// The laptop's warm-up: a pointer on the laptop (or focus on it) gets the
// first site ready before the tap lands, like the tea page.
let warmed = false;
const warmers = new Set();
export function warmWork() {
  if (warmed) return;
  warmed = true;
  warmers.forEach((listener) => listener());
}
export function onWarmWork(listener) {
  if (warmed) {
    listener();
    return () => {};
  }
  warmers.add(listener);
  return () => warmers.delete(listener);
}

export class WorkRail {
  // page: the page's root, inside the dialog that carries data-phase ('dive'
  // while the laptop's screen opens out, then 'in'). stage: the box the
  // cards float in.
  // rail: the list that holds them. refs: { slots, swings, bgs, shade },
  // filled by React, by project index. onSelect(j): a card was chosen here
  // (dragged to, or clicked at the side); React makes it the active one.
  constructor({ page, stage, rail, refs, count, onSelect }) {
    this.host = page.closest('dialog') ?? page;
    this.stage = stage;
    this.rail = rail;
    this.refs = refs;
    this.n = count;
    this.onSelect = onSelect;

    this.list = [];
    this.active = 0;
    this.rtl = false;
    this.reduced = false;
    this.isOpen = false;
    this.L = null;

    this.offset = 0;
    this.vel = 0;
    this.hand = null;
    this.press = null;
    this.dragged = false;

    this.theta = new Float64Array(count);
    this.omega = new Float64Array(count);
    // Each card lands with its own small wobble, the same on every visit.
    this.kick = Array.from({ length: count }, (_, i) => {
      const r = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      return (r >= 0 ? 1 : -1) * (1.5 + Math.abs(r) * 2);
    });
    this.landed = new Set();
    this.weight = new Float64Array(count);
    this.shown = new Uint8Array(count);

    this.t = 0;
    this.acc = 0;
    this.last = 0;
    this.raf = 0;
    this.enterAt = 0;
    this.swap = null;
    this.dive = null;
    this.stopTimer = 0;
    this.pending = new WeakSet();
    this.blocked = new WeakSet();

    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onClick = this.onClick.bind(this);
    this.onVisibility = this.onVisibility.bind(this);
    stage.addEventListener('pointerdown', this.onPointerDown);
    stage.addEventListener('pointermove', this.onPointerMove);
    stage.addEventListener('pointerup', this.onPointerUp);
    stage.addEventListener('pointercancel', this.onPointerUp);
    stage.addEventListener('click', this.onClick, true);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.resize = new ResizeObserver(() => {
      if (!this.isOpen) return;
      this.measure();
      this.settle();
      this.render();
    });
    this.resize.observe(stage);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.stopTimer);
    this.resize.disconnect();
    this.stage.removeEventListener('pointerdown', this.onPointerDown);
    this.stage.removeEventListener('pointermove', this.onPointerMove);
    this.stage.removeEventListener('pointerup', this.onPointerUp);
    this.stage.removeEventListener('pointercancel', this.onPointerUp);
    this.stage.removeEventListener('click', this.onClick, true);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.pauseAll();
  }

  // The state React owns: which projects are in view, which one is active,
  // the reading direction and the motion preference.
  update({ list, active, rtl, reduced }) {
    this.rtl = rtl;
    this.reduced = reduced;
    const sameList = list.length === this.list.length && list.every((v, k) => v === this.list[k]);
    if (!sameList) {
      const before = this.list;
      this.list = list;
      this.active = active;
      if (this.isOpen && before.length && !reduced && !this.dive) {
        // The old cards fade where they are; the new ones rise once they
        // have gone (step()).
        this.swap = { list: before, at: this.t };
      } else {
        this.swap = null;
        this.settle();
        // During the dive the cards still wait for the landing.
        if (!this.dive) this.enterAt = this.t;
        this.landed.clear();
      }
      return;
    }
    if (active === this.active) return;
    this.active = active;
    if (!this.isOpen) return;
    if (this.reduced) {
      this.settle();
      this.rail.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    }
    // Now, not on the next frame: React moves keyboard focus to the new
    // card straight after this, and it has to be rendered by then.
    this.render();
  }

  // A card chosen here (a drag, a click at the side): the rail heads there at
  // once, and React follows.
  select(j) {
    const next = clamp(j, 0, this.list.length - 1);
    if (next === this.active) return;
    this.active = next;
    if (this.reduced) {
      this.settle();
      this.rail.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    }
    this.onSelect(next);
  }

  open({ dive }) {
    clearTimeout(this.stopTimer);
    this.isOpen = true;
    this.measure();
    this.t = 0;
    this.acc = 0;
    this.hand = null;
    this.press = null;
    this.swap = null;
    this.theta.fill(0);
    this.omega.fill(0);
    this.landed.clear();
    this.blocked = new WeakSet();
    this.settle();
    this.clearDive();
    if (dive && this.list.length) {
      this.dive = { index: this.list[this.active], flight: null, zero: 0, timed: false, anims: [], opening: null };
      // The page waits for the glass to open out (paintDive).
      this.enterAt = Infinity;
      this.host.dataset.phase = 'dive';
    } else {
      this.dive = null;
      this.enterAt = 0.12;
      this.host.dataset.phase = 'in';
    }
    // Everything in place before the dialog's first frame.
    this.render();
    this.loop();
  }

  // The dialog fades out over 180ms; the cards keep floating through it,
  // then the clock stops and the videos rest.
  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.press = null;
    this.hand = null;
    // Out in the middle of the dive: the site rides the camera back out, as
    // HeroScene reverses it.
    this.dive?.anims.forEach((animation) => {
      animation.updatePlaybackRate(-ZOOM_IN_MS / ZOOM_OUT_MS);
      animation.play();
    });
    clearTimeout(this.stopTimer);
    this.stopTimer = setTimeout(() => {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.pauseAll();
      this.clearDive();
    }, 240);
  }

  loop() {
    if (this.raf) return;
    this.last = performance.now();
    const frame = (now) => {
      this.raf = requestAnimationFrame(frame);
      const dt = Math.min(MAX_FRAME, Math.max(0, (now - this.last) / 1000));
      this.last = now;
      this.acc += dt;
      while (this.acc >= STEP) {
        this.step(STEP);
        this.acc -= STEP;
        this.t += STEP;
      }
      this.render();
    };
    this.raf = requestAnimationFrame(frame);
  }

  measure() {
    const box = this.stage.getBoundingClientRect();
    const W = box.width;
    const H = box.height;
    if (!W || !H) return;
    const mobile = W < 640;
    // A card is three quarters of a phone's width and three eighths of a
    // laptop's (540px at 1440), in between in proportion, and never taller
    // than the room it floats in.
    const share = clamp(0.74 - ((W - 390) / 1050) * 0.365, 0.375, 0.74);
    const bob = mobile ? 6 : 9;
    const tag = 44;
    let cw = clamp(W * share, 220, 680);
    let ch = (cw * 9) / 16;
    const room = H - tag - bob * 2 - 12;
    if (ch > room) {
      ch = Math.max(100, room);
      cw = (ch * 16) / 9;
    }
    const gap = mobile ? 16 : cw * 0.093;
    this.L = { W, cw, ch, sp: cw + gap, cy: (H - tag) / 2, bob };
    this.stage.style.setProperty('--card-w', `${cw.toFixed(1)}px`);
    this.stage.style.setProperty('--card-h', `${ch.toFixed(1)}px`);
  }

  // Straight to the active card, at rest.
  settle() {
    if (!this.L) return;
    this.offset = -this.active * this.L.sp;
    this.vel = 0;
  }

  step(h) {
    if (!this.L) return;
    const { sp } = this.L;
    if (this.swap && this.t >= this.swap.at + SWAP_TIME) {
      this.swap = null;
      this.settle();
      this.enterAt = this.t;
      this.landed.clear();
    }

    let accel = 0;
    if (this.reduced) {
      this.offset = this.hand ?? -this.active * sp;
      this.vel = 0;
    } else if (!this.swap) {
      const held = this.hand !== null;
      const target = held ? this.hand : -this.active * sp;
      accel = (held ? HAND : SPRING) * (target - this.offset) - (held ? HAND_DAMP : SPRING_DAMP) * this.vel;
      this.vel += accel * h;
      this.offset += this.vel * h;
    }

    const list = this.swap ? this.swap.list : this.list;
    for (let j = 0; j < list.length; j++) {
      const i = list[j];
      if (this.reduced) {
        this.theta[i] = 0;
        this.omega[i] = 0;
        continue;
      }
      if (!this.swap && !this.landed.has(i) && this.t >= this.enterAt + RISE_STAGGER * j + LAND_AT) {
        this.landed.add(i);
        this.omega[i] += this.kick[i] * 0.5;
      }
      const alpha =
        -LEAN_K * this.theta[i] -
        LEAN_DAMP * this.omega[i] -
        accel * LEAN_PUSH +
        LEAN_SWAY * Math.sin(this.t * 0.9 + i * 1.7);
      this.omega[i] += alpha * h;
      this.theta[i] = clamp(this.theta[i] + this.omega[i] * h, -LEAN_MAX, LEAN_MAX);
    }
  }

  render() {
    const L = this.L;
    if (!L) return;
    const { W, cw, sp, cy, bob } = L;
    const { slots, swings } = this.refs;
    const t = this.t;
    const mid = W / 2;
    const out = this.swap ? 1 - clamp((t - this.swap.at) / SWAP_TIME, 0, 1) : 1;
    const list = this.swap ? this.swap.list : this.list;
    const { weight, shown } = this;
    weight.fill(0);
    shown.fill(0);
    // The active card stays rendered even while it is out of sight or has not
    // risen yet, so keyboard focus can land on it at any moment (Tab as the
    // page opens, Home, End).
    const held = this.swap ? -1 : this.list[this.active];

    for (let j = 0; j < list.length; j++) {
      const i = list[j];
      const slot = slots[i];
      const swing = swings[i];
      const xL = mid + j * sp + this.offset;
      const d = xL - mid;
      weight[i] = clamp(1 - Math.abs(d) / sp, 0, 1) * out;
      if (!slot || !swing) continue;
      const rise = this.swap ? 1 : clamp((t - this.enterAt - RISE_STAGGER * j) / RISE_TIME, 0, 1);
      const alpha = (this.reduced ? rise : easeOut(rise)) * out;
      if (i !== held && (alpha <= 0 || Math.abs(d) > mid + cw)) continue;
      shown[i] = 1;
      const x = this.rtl ? W - xL : xL;
      const lit = clamp(1 - Math.abs(d) / (sp * 0.6), 0, 1);
      const float = this.reduced ? 0 : Math.sin(t * 1.1 + i * 1.9) * bob + (1 - easeOut(rise)) * RISE_DROP;
      slot.style.transform = `translate3d(${x.toFixed(2)}px, ${(cy + float).toFixed(2)}px, 0)`;
      slot.style.opacity = alpha.toFixed(3);
      slot.style.zIndex = String(10 + Math.round(lit * 10));
      slot.style.setProperty('--lit', lit.toFixed(3));
      const turn = clamp((-(x - mid) / W) * 40, -30, 30);
      const lean = (this.rtl ? -1 : 1) * this.theta[i];
      swing.style.transform = `perspective(1400px) rotateY(${turn.toFixed(2)}deg) rotate(${lean.toFixed(4)}rad) scale(${(0.84 + 0.16 * lit).toFixed(4)})`;
    }
    // A card out of sight is not drawn at all. Its cover still loads if it is
    // near the middle (WorkPanel); one further away waits to be drawn.
    for (let i = 0; i < this.n; i++) {
      const slot = slots[i];
      if (!slot) continue;
      const display = shown[i] ? 'block' : 'none';
      if (slot.style.display !== display) slot.style.display = display;
    }

    if (this.dive) {
      this.paintDive();
      return;
    }
    // During a new filter the first new site comes in as the old ones go.
    if (this.swap && this.list.length) {
      const first = this.list[this.active] ?? this.list[0];
      weight[first] = Math.max(weight[first], 1 - out);
    }
    this.paintBackgrounds(weight);
  }

  paintBackgrounds(weight) {
    const { bgs } = this.refs;
    let top = -1;
    for (let i = 0; i < this.n; i++) {
      if (weight[i] > 0 && (top < 0 || weight[i] > weight[top])) top = i;
    }
    for (let i = 0; i < this.n; i++) {
      const el = bgs[i];
      if (!el) continue;
      const w = i === top ? 1 : weight[i];
      el.style.opacity = w.toFixed(3);
      el.style.zIndex = i === top ? '1' : '2';
      // Under reduced motion the layers cross-fade on a CSS transition, so
      // they stay rendered while it runs.
      const visibility = w > 0 || this.reduced ? 'visible' : 'hidden';
      if (el.style.visibility !== visibility) el.style.visibility = visibility;
      const media = el.firstElementChild;
      if (media?.tagName === 'VIDEO') this.media(media, w > 0);
    }
  }

  // The camera is flying into the laptop: the site fades onto its glass and
  // rides it in. Just before the landing the glass opens out to the whole
  // page as the light settles to the page's (CSS reads --dive: blur and dim
  // grow with it); then the page itself comes in.
  paintDive() {
    const { bgs, shade } = this.refs;
    const dive = this.dive;
    const layer = bgs[dive.index];
    for (let i = 0; i < this.n; i++) {
      if (bgs[i] && i !== dive.index) this.hide(bgs[i]);
    }
    if (!dive.flight) {
      // The camera sets off with this page (HeroScene), and the site's layer
      // arrives with the page's next render. Without both by now, the page
      // opens without the dive.
      const flight = currentFlight();
      if (!layer || !flight) {
        if (layer) this.hide(layer);
        if (this.t > DIVE_WAIT) this.endDive();
        return;
      }
      this.startDive(layer, flight);
    }
    // The camera's clock: it may set off a few frames after this page.
    const { animation } = dive.flight;
    if (!dive.timed && animation.startTime !== null) {
      dive.timed = true;
      dive.zero = this.t - animation.currentTime / 1000;
    }
    const flown = this.t - dive.zero;
    const opensAt = ZOOM_IN_MS / 1000 - DIVE_OPEN_EARLY;
    const q = easeInOut(clamp((flown - opensAt) / DIVE_OPEN, 0, 1));
    if (layer.style.visibility !== 'visible') layer.style.visibility = 'visible';
    layer.style.zIndex = '1';
    layer.style.opacity = clamp((flown - DIVE_FADE_AT) / DIVE_FADE, 0, 1).toFixed(3);
    layer.style.setProperty('--dive', q.toFixed(3));
    if (shade) shade.style.opacity = q.toFixed(3);
    const media = layer.firstElementChild;
    if (media?.tagName === 'VIDEO') this.media(media, true);
    if (!this.isOpen) return;
    if (!dive.opening && flown >= opensAt) {
      layer.style.clipPath = '';
      dive.opening = layer.animate([{ clipPath: dive.clip }, { clipPath: WHOLE_PAGE }], {
        duration: DIVE_OPEN * 1000,
        easing: EASE_IN_OUT,
      });
    }
    // Landed: the layer is back where it rests on the page.
    if (dive.anims.length && dive.anims.every((a) => a.playState === 'finished')) {
      dive.anims.forEach((a) => a.cancel());
      dive.anims = [];
    }
    if (q >= 1 && !dive.anims.length && dive.opening.playState === 'finished') this.endDive();
  }

  // The site rides the camera. Its layer runs the camera's move backwards
  // from where it rests on the page: at the end it is exactly the page's
  // background, and at the start the window cut from it (the glass as it
  // will land) sits on the laptop's glass. These run on the compositor from
  // the camera's own start time, so the two cannot drift apart, as anything
  // measured frame by frame on the main thread would.
  startDive(layer, flight) {
    const dive = this.dive;
    const media = layer.firstElementChild;
    // Measured at rest, before anything moves: the page's box and the site
    // as it lies on it.
    const box = layer.getBoundingClientRect();
    const frames = media && this.coverFrames(media.getBoundingClientRect(), box, flight);
    const { scale, dx, dy, focus, glass } = flight;
    dive.flight = flight;
    dive.clip = `polygon(${glass.map(([x, y]) => `${px(x - box.left)} ${px(y - box.top)}`).join(', ')})`;
    layer.style.transformOrigin = `${px(focus.x - box.left)} ${px(focus.y - box.top)}`;
    layer.style.clipPath = dive.clip;
    dive.anims = [
      layer.animate(
        [{ transform: `translate(${-dx}px, ${-dy}px) scale(${(1 / scale).toFixed(5)})` }, { transform: 'none' }],
        ZOOM_TIMING,
      ),
    ];
    if (media) dive.anims.push(media.animate(frames, ZOOM_TIMING));
    const sync = () => {
      if (this.dive !== dive || animationStart(flight) === null) return;
      dive.anims.forEach((a) => {
        a.startTime = animationStart(flight);
      });
    };
    if (animationStart(flight) === null) flight.animation.ready.then(sync).catch(() => {});
    else sync();
    dive.zero = this.t;
  }

  // The glass is squarer than the page, so the site starts a little larger
  // than it lies on the page, enough to cover the glass, and is exactly its
  // page size when the camera lands; from the moment the glass opens out it
  // covers the whole page. Worked out on the camera's progress, which the
  // shared easing maps time to, so each keyframe sits where the camera is.
  coverFrames(bg, box, flight) {
    const { scale, dx, dy, focus, glass } = flight;
    const xs = glass.map(([x]) => x);
    const ys = glass.map(([, y]) => y);
    const opens = progressAt(ZOOM_IN_MS - DIVE_OPEN_EARLY * 1000);
    const steps = Array.from({ length: DIVE_STEPS + 1 }, (_, i) => i / DIVE_STEPS);
    steps.push(opens);
    steps.sort((a, b) => a - b);
    return steps.map((e) => {
      const whole = e >= opens;
      const size = 1 / scale + (1 - 1 / scale) * e;
      // One axis: how far the site must reach from its centre to cover what
      // shows of the window, against how far it does.
      const need = (lo, hi, min, max, o, shift, mid, half) => {
        const at = (v) => o - shift * (1 - e) + size * (v - o);
        const centre = at(mid);
        const from = whole ? min : Math.max(at(lo), min);
        const to = whole ? max : Math.min(at(hi), max);
        return Math.max(centre - from, to - centre) / (size * half);
      };
      const k = Math.max(
        1,
        need(Math.min(...xs), Math.max(...xs), box.left, box.right, focus.x, dx, bg.x + bg.width / 2, bg.width / 2),
        need(Math.min(...ys), Math.max(...ys), box.top, box.bottom, focus.y, dy, bg.y + bg.height / 2, bg.height / 2),
      );
      // A little more, where the straight line between two keyframes can
      // cut a corner.
      return { offset: e, transform: k > 1 ? `scale(${(1 + (k - 1) * 1.08).toFixed(4)})` : 'none' };
    });
  }

  endDive() {
    this.clearDive();
    this.host.dataset.phase = 'in';
    if (this.enterAt === Infinity) this.enterAt = this.t;
  }

  clearDive() {
    const dive = this.dive;
    this.dive = null;
    const { bgs, shade } = this.refs;
    if (shade) shade.style.opacity = '';
    if (!dive) return;
    dive.anims.forEach((a) => a.cancel());
    dive.opening?.cancel();
    const layer = bgs[dive.index];
    if (layer) {
      layer.style.clipPath = '';
      layer.style.transformOrigin = '';
      layer.style.removeProperty('--dive');
    }
  }

  hide(layer) {
    if (layer.style.opacity !== '0') layer.style.opacity = '0';
    if (layer.style.visibility !== 'hidden') layer.style.visibility = 'hidden';
    const media = layer.firstElementChild;
    if (media?.tagName === 'VIDEO') this.media(media, false);
  }

  // Play the video while its site is on screen, rest it otherwise. Reduced
  // motion and Save-Data keep the first frame (the poster). A browser that
  // refuses to play (iOS Low Power Mode) is not asked again until next time.
  media(video, on) {
    const playable = !this.reduced && !navigator.connection?.saveData;
    if (on && this.isOpen && playable && !document.hidden) {
      if (!video.paused || this.pending.has(video) || this.blocked.has(video)) return;
      this.pending.add(video);
      video.preload = 'auto';
      video
        .play()
        .catch((error) => {
          // Passed by before it could start: the pause ended this play, not
          // the browser, so it plays when its site comes back.
          if (error?.name !== 'AbortError') this.blocked.add(video);
        })
        .finally(() => this.pending.delete(video));
    } else if (!video.paused) {
      video.pause();
    }
  }

  pauseAll() {
    this.refs.bgs.forEach((el) => {
      const media = el?.firstElementChild;
      if (media?.tagName === 'VIDEO' && !media.paused) media.pause();
    });
  }

  onVisibility() {
    if (document.hidden) this.pauseAll();
  }

  // --- drag ---------------------------------------------------------------

  onPointerDown(event) {
    this.dragged = false;
    if (!this.isOpen || !this.L || this.dive || this.swap || !event.isPrimary || event.button !== 0) return;
    this.press = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      from: this.offset,
      moved: false,
      trail: [[event.timeStamp, event.clientX]],
    };
  }

  onPointerMove(event) {
    const press = this.press;
    if (!press || event.pointerId !== press.id) return;
    const dx = event.clientX - press.x;
    if (!press.moved) {
      if (Math.abs(dx) < DRAG_FROM) return;
      // Mostly up or down: the visitor is scrolling the page, not the rail.
      if (Math.abs(event.clientY - press.y) > Math.abs(dx)) {
        this.press = null;
        return;
      }
      press.moved = true;
      this.stage.setPointerCapture(event.pointerId);
      this.stage.dataset.dragging = '';
    }
    const min = -(this.list.length - 1) * this.L.sp;
    let next = press.from + dx * (this.rtl ? -1 : 1);
    if (next > 0) next *= EDGE_GIVE;
    else if (next < min) next = min + (next - min) * EDGE_GIVE;
    this.hand = next;
    press.trail.push([event.timeStamp, event.clientX]);
    while (press.trail.length > 2 && event.timeStamp - press.trail[0][0] > 100) press.trail.shift();
  }

  onPointerUp(event) {
    const press = this.press;
    if (!press || event.pointerId !== press.id) return;
    this.press = null;
    if (!press.moved) return;
    this.dragged = true;
    delete this.stage.dataset.dragging;
    if (this.stage.hasPointerCapture(event.pointerId)) this.stage.releasePointerCapture(event.pointerId);
    const [t0, x0] = press.trail[0];
    const elapsed = Math.max(1, event.timeStamp - t0);
    const speed = ((event.clientX - x0) / elapsed) * (this.rtl ? -1 : 1); // px/ms, rail direction
    const from = this.hand ?? this.offset;
    this.hand = null;
    let j = Math.round(-(from + speed * CARRY) / this.L.sp);
    if (j === this.active && Math.abs(speed) > FLICK) j += speed < 0 ? 1 : -1;
    this.select(j);
  }

  // A card at the side comes to the middle; the one in the middle is a link
  // to its live site. A drag never opens anything.
  onClick(event) {
    if (this.dragged) {
      this.dragged = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const card = event.target.closest('.work-card');
    if (!card || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const j = this.list.indexOf(Number(card.dataset.index));
    if (j >= 0 && j !== this.active) {
      event.preventDefault();
      this.select(j);
    }
  }
}
