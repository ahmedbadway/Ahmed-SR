import { GLASS, HERO_GLASS_BOX } from '../data/TeaGeometry.js';

// The way into the tea page (Ahmed, 2026-12-16): the glass lifts off the
// table. Tapping the tea, the camera pushes in a little toward it while the
// rooftop softens into the page's background, and the glass rises from the
// table to the middle of the screen, where it becomes the tea page's glass.
// Nothing else moves: the scene stays the background, so the page and the
// rooftop are one place.
//
// Two glasses make the trip: the one painted on the rooftop (cut out of the
// scene, see scripts/BuildTeaImages.mjs) and the tea page's own. They move as
// one along the same path, and the painted one hands over to the real one
// while they are still small, so the change of picture cannot be seen. The
// table under the glass is covered by a patch (.scene-table) for as long as
// the glass is off it.
//
// Every part is a Web Animation (transform, filter and opacity) on one clock,
// like utils/AboutFlip.js: a tap skips to the end, and a close plays it
// backwards from wherever it is, so the glass goes back to its place on the
// table. Once landed, the resting styles take over (the same look:
// .scene[data-tea] and .tea in index.css). Reduced motion and deep links get no trip:
// the rooftop blurs and the glass fades in where it stands.

const LIFT = 'cubic-bezier(0.6, 0, 0.2, 1)';
// How soft the rooftop gets behind the page: blur (px), brightness, and the
// camera's push toward the glass. The resting styles read them from the
// scene (.scene[data-tea] in index.css), so they live here only.
const SOFT = { blur: 8, dim: 0.52, push: 1.1 };
const T = {
  start: 50,
  land: 1600, // the glass is in place
  // The painted glass gives way to the real one early in the trip, while
  // both are still small: the painted one is a small cut-out of the scene
  // and would show blown up.
  handover: [120, 520],
  soften: 1800, // the rooftop has softened into the background
};
const STILL_MS = 450;
const CLOSE_RATE = 1.6;

const settled = (animations) => Promise.all(animations.map((animation) => animation.finished)).catch(() => {});

// Where the rooftop's glass is on screen. Layout boxes, not the drawn ones,
// so the scene's own push (a transform) never moves the target.
function heroRect(scene) {
  const stage = scene.querySelector('.scene-stage');
  const x = scene.offsetLeft + stage.offsetLeft;
  const y = scene.offsetTop + stage.offsetTop - window.scrollY;
  return {
    x: x + (HERO_GLASS_BOX.x / 100) * stage.offsetWidth,
    y: y + (HERO_GLASS_BOX.y / 100) * stage.offsetHeight,
    w: (HERO_GLASS_BOX.w / 100) * stage.offsetWidth,
    h: (HERO_GLASS_BOX.h / 100) * stage.offsetHeight,
  };
}

// The glass and saucer inside the tea page's glass picture, on screen.
function bodyRect(glass) {
  const r = glass.getBoundingClientRect();
  const { x0, x1, y0, y1 } = GLASS.body;
  return { x: r.left + x0 * r.width, y: r.top + y0 * r.height, w: (x1 - x0) * r.width, h: (y1 - y0) * r.height };
}

const centre = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

function placeHero(img, hero) {
  img.style.left = `${hero.x.toFixed(1)}px`;
  img.style.top = `${hero.y.toFixed(1)}px`;
  img.style.width = `${hero.w.toFixed(1)}px`;
  img.style.height = `${hero.h.toFixed(1)}px`;
}

// The trip, measured now: the page's glass flies from the table to its place
// (the lift layer moves; the glass inside keeps its own animations), and the
// painted glass flies the same path the other way round.
function tripAnimations(lift) {
  const { scene, layer, glass, heroGlass, shade } = lift;
  const hero = heroRect(scene);
  const body = bodyRect(glass);
  const h = centre(hero);
  const b = centre(body);
  const scale = hero.h / body.h;

  placeHero(heroGlass, hero);
  layer.style.transformOrigin = `${b.x.toFixed(1)}px ${b.y.toFixed(1)}px`;
  scene.style.setProperty('--tea-origin', `${(h.x - scene.offsetLeft).toFixed(1)}px ${(h.y - scene.offsetTop).toFixed(1)}px`);

  const trip = { delay: T.start, duration: T.land - T.start, easing: LIFT, fill: 'both' };
  const handover = { delay: T.handover[0], duration: T.handover[1] - T.handover[0], easing: 'ease', fill: 'both' };
  const soften = { delay: T.start, duration: T.soften - T.start, easing: LIFT, fill: 'both' };
  const far = `translate(${(h.x - b.x).toFixed(1)}px, ${(h.y - b.y).toFixed(1)}px) scale(${scale.toFixed(4)})`;
  const near = `translate(${(b.x - h.x).toFixed(1)}px, ${(b.y - h.y).toFixed(1)}px) scale(${(1 / scale).toFixed(4)})`;
  return [
    layer.animate([{ transform: far }, { transform: 'none' }], trip),
    heroGlass.animate([{ transform: 'none' }, { transform: near }], trip),
    glass.animate([{ opacity: 0 }, { opacity: 1 }], handover),
    heroGlass.animate([{ opacity: 1 }, { opacity: 0 }], handover),
    scene.animate(
      [
        { filter: 'blur(0px) brightness(1)', transform: 'scale(1)' },
        { filter: `blur(${SOFT.blur}px) brightness(${SOFT.dim})`, transform: `scale(${SOFT.push})` },
      ],
      soften
    ),
    shade.animate([{ opacity: 0 }, { opacity: 1 }], soften),
  ];
}

// The same place reached without the trip: a fade.
function stillAnimations(lift) {
  const { scene, glass, shade } = lift;
  const timing = { duration: STILL_MS, easing: 'ease', fill: 'both' };
  return [
    glass.animate([{ opacity: 0 }, { opacity: 1 }], timing),
    scene.animate([{ filter: 'blur(0px) brightness(1)' }, { filter: `blur(${SOFT.blur}px) brightness(${SOFT.dim})` }], timing),
    shade.animate([{ opacity: 0 }, { opacity: 1 }], timing),
  ];
}

// Opens the tea page. `moving` is false for reduced motion and for a deep
// link (there was no rooftop to lift the glass from). Returns the lift, for
// skipLift, closeLift and clearLift; lift.landed resolves when the page can
// ask its first question.
export function openLift(dialog, { moving }) {
  const scene = document.querySelector('.scene');
  const lift = {
    scene,
    layer: dialog.querySelector('.tea-lift'),
    glass: dialog.querySelector('.tea-glass'),
    heroGlass: dialog.querySelector('.tea-hero-glass'),
    shade: dialog.querySelector('.tea-shade'),
    moving: Boolean(moving && scene),
    animations: [],
    done: false,
  };
  if (scene) {
    scene.dataset.tea = '';
    scene.style.setProperty('--tea-blur', `${SOFT.blur}px`);
    scene.style.setProperty('--tea-dim', SOFT.dim);
    scene.style.setProperty('--tea-push', lift.moving ? SOFT.push : 1);
  }
  lift.animations = lift.moving ? tripAnimations(lift) : stillAnimations(lift);
  lift.landed = settled(lift.animations).then(() => {
    if (lift.closing) return false;
    lift.done = true;
    // The resting styles hold the same look from here.
    lift.animations.forEach((animation) => animation.cancel());
    return true;
  });
  return lift;
}

// A tap or a key during the trip jumps to the end.
export function skipLift(lift) {
  if (!lift || lift.done || lift.closing) return;
  lift.animations.forEach((animation) => animation.finish());
}

// Takes the glass back to the table. Resolves when the dialog can close.
export async function closeLift(lift) {
  if (!lift) return;
  lift.closing = true;
  if (!lift.moving) {
    // From wherever the fade got to.
    const at = lift.done ? STILL_MS : Math.min(lift.animations[0]?.currentTime ?? STILL_MS, STILL_MS);
    if (lift.done) lift.animations = stillAnimations(lift);
    await backwards(lift.animations, at, 1.5);
    return;
  }
  // Once landed the trip has handed over to the resting styles: rebuild it
  // at its end, measured afresh (the screen may have turned meanwhile).
  let at = T.soften;
  if (lift.done) lift.animations = tripAnimations(lift);
  else at = Math.min(lift.animations[4]?.currentTime ?? T.soften, T.soften);
  await backwards(lift.animations, at, CLOSE_RATE);
}

// Plays every animation back from `at` to the start, on one clock.
async function backwards(animations, at, rate) {
  const now = document.timeline.currentTime;
  if (now === null) return;
  animations.forEach((animation) => {
    animation.pause();
    animation.currentTime = at;
    animation.playbackRate = -rate;
    animation.startTime = now + at / rate;
  });
  await settled(animations);
}

// Puts the rooftop back at rest (the dialog has closed, or is reopening).
export function clearLift(lift) {
  if (!lift) return;
  lift.closing = true;
  lift.animations.forEach((animation) => animation.cancel());
  if (lift.scene) {
    delete lift.scene.dataset.tea;
    ['--tea-origin', '--tea-blur', '--tea-dim', '--tea-push'].forEach((name) => lift.scene.style.removeProperty(name));
  }
  lift.layer.style.removeProperty('transform-origin');
}
