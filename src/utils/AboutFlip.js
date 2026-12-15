import { PAN, PAN_QUERY } from '../data/AboutGeometry.js';

// The About flip (Ahmed, 2026-12-15): tapping Ahmed turns the rooftop over,
// and About is on its back.
//
// It turns in two halves that meet edge-on. The scene (in the page) turns
// from 0 to 90 degrees, then the back (the About dialog, in the top layer)
// turns from -90 to 0. At 90 degrees a face has no width, so neither shows
// and the hand-over cannot be seen: the dialog never needs a copy of the
// scene. Before the turn a word pops out of Ahmed and flies through the
// camera while the scene steps back, blurs and darkens (after the reference
// Ahmed sent); after it the back pulls into focus, grows back to full size
// and its words arrive. Screens narrower than 5:4 then pan from Ahmed to the
// wall, where the numbers are.
//
// Every part is a Web Animation (transform, filter and opacity, so the
// compositor runs them) sampled from the timeline below, the same one as
// the approved mockup. They share one clock: a tap skips to the end, and a
// close plays the turn backwards from wherever it is. Reduced motion and
// deep links get no turn and no pan: the back fades in, then its words.

const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'; // --ease-out
const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)'; // --ease-in-out

const clamp = (x) => Math.min(1, Math.max(0, x));
const seg = (t, [a, b]) => clamp((t - a) / (b - a));
const out = (x) => 1 - (1 - x) ** 3;
const inOut = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);

// The timeline, in ms from the tap.
const T = {
  pop: [250, 550], // the word pops out of Ahmed
  fly: [550, 1350], // and flies through the camera
  wordOut: [1100, 1350],
  shrink: [500, 1200], // the scene steps back
  blur: [550, 1400],
  dim: [550, 1600],
  turn: [1000, 2500], // edge-on halfway through
  focus: [1900, 2800], // the back pulls into focus
  settle: [2300, 2900], // and grows back to full size
};
const EDGE = (T.turn[0] + T.turn[1]) / 2;
const LANDED = T.settle[1];

// The words on the back: the title in the sky one line after another, then
// the numbers on the wall (after the pan, where there is one).
const WORDS_AT = 2700;
const WORDS_STEP = 150;
const WALL_AT = 3300;
const WALL_STEP = 350;
const PAN_SPAN = [3300, 4700];

// A close plays the turn backwards this much faster.
const CLOSE_RATE = 2.6;

// Keyframes are sampled at 30 per second; the browser fills in between.
const STEP = 1000 / 30;

function sample(from, to, frame) {
  const n = Math.max(1, Math.round((to - from) / STEP));
  return Array.from({ length: n + 1 }, (_, i) => ({ ...frame(from + ((to - from) * i) / n), offset: i / n }));
}

// Where the turning card is at time t: it steps back, lifts toward the camera
// at the middle of the turn (with a slight tilt, as a hand would turn it) and
// comes back to full size once the back has landed. Phones step back less
// and lift less, so the picture stays big on a small screen.
function pose(t, narrow) {
  const low = narrow ? 0.84 : 0.78;
  const shrink = out(seg(t, T.shrink));
  const settle = out(seg(t, T.settle));
  const turn = inOut(seg(t, T.turn));
  const arc = Math.sin(Math.PI * turn);
  return {
    scale: 1 - (1 - low) * (shrink - settle),
    lift: arc * (narrow ? 60 : 140),
    angle: turn * 180,
    tilt: arc * 4,
    round: 18 * shrink * (1 - settle),
  };
}

const transformOf = (p, angle) =>
  `perspective(1800px) translateZ(${(-p.lift).toFixed(1)}px) scale(${p.scale.toFixed(4)}) ` +
  `rotateY(${angle.toFixed(2)}deg) rotateX(${p.tilt.toFixed(2)}deg)`;

function sceneFrames(narrow) {
  const blur = narrow ? 10 : 14;
  const frames = sample(0, EDGE, (t) => {
    const p = pose(t, narrow);
    return {
      transform: transformOf(p, p.angle),
      filter: `blur(${(seg(t, T.blur) * blur).toFixed(2)}px) brightness(${(1 - 0.6 * seg(t, T.dim)).toFixed(3)})`,
      borderRadius: `${p.round.toFixed(2)}px`,
      opacity: 1,
    };
  });
  // Edge-on the scene has no width, but antialiasing can still draw a hairline.
  frames[frames.length - 1].opacity = 0;
  return frames;
}

function backFrames(narrow) {
  const blur = narrow ? 12 : 16;
  const frames = sample(EDGE, LANDED, (t) => {
    const p = pose(t, narrow);
    return {
      transform: transformOf(p, p.angle - 180),
      filter: `blur(${((1 - out(seg(t, T.focus))) * blur).toFixed(2)}px)`,
      borderRadius: `${p.round.toFixed(2)}px`,
      opacity: 1,
    };
  });
  frames[0].opacity = 0;
  return frames;
}

function wordFrames() {
  return sample(0, T.fly[1], (t) => {
    const pop = out(seg(t, T.pop));
    const fly = seg(t, T.fly) ** 3;
    return {
      opacity: (pop * (1 - seg(t, T.wordOut))).toFixed(3),
      transform: `translate(-50%, -50%) scale(${((0.85 + 0.15 * pop) * (1 + fly * 14)).toFixed(3)})`,
      filter: `blur(${(fly * 6).toFixed(2)}px)`,
    };
  });
}

// A line rises into place; under reduced motion it only fades.
const riseFrames = (still) =>
  still
    ? [{ opacity: 0 }, { opacity: 1 }]
    : [
        { opacity: 0, transform: 'translateY(10px)' },
        { opacity: 1, transform: 'none' },
      ];

// The wall's words are wiped on in the reading direction, like light
// sweeping across the stone; under reduced motion they only fade.
function wipeFrames(rtl, still) {
  if (still) return [{ opacity: 0 }, { opacity: 1 }];
  return rtl
    ? [{ clipPath: 'inset(-30% -2% -30% 100%)' }, { clipPath: 'inset(-30% -2% -30% 0%)' }]
    : [{ clipPath: 'inset(-30% 100% -30% -2%)' }, { clipPath: 'inset(-30% 0% -30% -2%)' }];
}

// The word starts on Ahmed's head (the top sixth of his hit area). Physical
// px on purpose: it sits on the artwork, which never mirrors.
function placeWord(word) {
  const me = document.querySelector('.scene-hit[data-obj="me"]')?.getBoundingClientRect();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const x = me ? me.left + me.width / 2 : w / 2;
  const y = me ? me.top + me.height * 0.15 : h * 0.3;
  word.style.left = `${Math.round(Math.min(Math.max(x, w * 0.2), w * 0.8))}px`;
  word.style.top = `${Math.round(Math.min(Math.max(y, h * 0.15), h * 0.6))}px`;
}

// How far the picture travels on a panning screen: from Ahmed to the wall,
// never past the picture's right edge. The stage rests on the wall (CSS),
// so the pan starts this far to the right of it.
function panDistance(face, stage) {
  const width = stage.offsetWidth;
  const edge = Math.min(0, face.clientWidth - width);
  return Math.max(-PAN.from * width, edge) - Math.max(-PAN.to * width, edge);
}

function turnAnimations({ scene, face, word, narrow }) {
  return [
    scene.animate(sceneFrames(narrow), { duration: EDGE, fill: 'both' }),
    face.animate(backFrames(narrow), { delay: EDGE, duration: LANDED - EDGE, fill: 'both' }),
    word.animate(wordFrames(), { duration: T.fly[1], fill: 'both' }),
  ];
}

function revealAnimations(face, { moving, rtl, wallAt }) {
  let line = 0;
  let wall = 0;
  return [...face.querySelectorAll('[data-reveal]')].map((el) => {
    const onWall = el.dataset.reveal === 'wall';
    let delay;
    if (moving) delay = onWall ? wallAt + WALL_STEP * wall++ : WORDS_AT + WORDS_STEP * line++;
    else delay = onWall ? 300 + 120 * wall++ : 120 + 80 * line++;
    return el.animate(onWall ? wipeFrames(rtl, !moving) : riseFrames(!moving), {
      delay,
      duration: onWall ? 450 : 500,
      easing: EASE_OUT,
      fill: 'both',
    });
  });
}

// Started in the same task, but pending animations may not all resolve in
// the same frame: pin them to one start time so the halves meet exactly.
function together(animations) {
  const now = document.timeline.currentTime;
  if (now === null) return;
  animations.forEach((animation) => {
    animation.startTime = now;
  });
}

const settled = (animations) => Promise.all(animations.map((animation) => animation.finished)).catch(() => {});
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const loaded = (img) =>
  new Promise((done) => {
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  });

// Opens About. `moving` is false for reduced motion and for a deep link
// (nothing to turn away from yet). Returns the flip, for skipFlip,
// closeFlip and clearFlip.
export function openFlip(dialog, { moving }) {
  const scene = document.querySelector('.scene');
  const face = dialog.querySelector('.about-face');
  const word = dialog.querySelector('.about-word');
  const stage = dialog.querySelector('.about-stage');
  const img = dialog.querySelector('.about-img');
  // The picture is lazy until now (most visits never turn the scene over),
  // and decodes off the main thread: start both, so it is ready to paint
  // when the back comes round.
  let ready = Promise.resolve();
  if (img) {
    img.loading = 'eager';
    ready = (img.complete ? ready : loaded(img)).then(() => img.decode()).catch(() => {});
  }
  const narrow = window.matchMedia(PAN_QUERY).matches;
  const rtl = document.documentElement.dir === 'rtl';
  const flip = { scene, face, word, narrow, moving: Boolean(moving && scene), turn: [], after: [], landed: false };

  let wallAt = WALL_AT;
  if (flip.moving) {
    scene.dataset.flip = '';
    placeWord(word);
    flip.turn = turnAnimations(flip);
    const dx = narrow ? panDistance(face, stage) : 0;
    if (dx > 1) {
      flip.after.push(
        stage.animate([{ transform: `translateX(${dx.toFixed(1)}px)` }, { transform: 'none' }], {
          delay: PAN_SPAN[0],
          duration: PAN_SPAN[1] - PAN_SPAN[0],
          easing: EASE_IN_OUT,
          fill: 'both',
        })
      );
      wallAt = PAN_SPAN[1];
    }
  } else {
    flip.turn = [face.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: EASE_OUT, fill: 'both' })];
  }
  flip.after.push(...revealAnimations(face, { moving: flip.moving, rtl, wallAt }));
  const all = [...flip.turn, ...flip.after];

  // Without the turn there is no first half to load and decode the picture
  // in, so the fade waits for it, briefly: the words never land on an
  // empty sky.
  if (!flip.moving) {
    all.forEach((animation) => animation.pause());
    Promise.race([ready, wait(1500)]).then(() => {
      if (!flip.closing) together(all);
    });
  } else {
    together(all);
  }

  // Once everything has played, the resting styles take over (the same look),
  // so nothing keeps a filter or a 3D layer on a full-screen picture.
  settled(all).then(() => {
    if (flip.closing) return;
    flip.landed = true;
    all.forEach((animation) => animation.cancel());
  });
  return flip;
}

// A tap or a key during the opening jumps to the end.
export function skipFlip(flip) {
  if (!flip || flip.landed || flip.closing) return;
  [...flip.turn, ...flip.after].forEach((animation) => animation.finish());
}

// Turns the scene back the way it came. Resolves when the dialog can close.
export async function closeFlip(flip) {
  if (!flip) return;
  flip.closing = true;
  // The words and the pan hold where they are: they turn away with the back.
  // (Once landed they are idle, and a pause would replay them from the start.)
  flip.after.forEach((animation) => {
    if (animation.playState !== 'idle') animation.pause();
  });

  if (!flip.moving) {
    // From wherever the fade in got to (it may not have started).
    const from = getComputedStyle(flip.face).opacity;
    flip.turn.forEach((animation) => animation.cancel());
    const fade = flip.face.animate([{ opacity: from }, { opacity: 0 }], { duration: 180, easing: EASE_OUT, fill: 'both' });
    flip.turn = [fade];
    await settled([fade]);
    return;
  }

  // After landing the turn has handed over to the resting styles: rebuild
  // it at its end. Before that, the back's half tells the time (it runs to
  // LANDED; the scene's half stops counting at the edge). The word only
  // flies back while it is still in flight.
  let at = LANDED;
  if (flip.landed) {
    flip.turn = turnAnimations(flip);
  } else {
    at = Math.min(flip.turn[1].currentTime ?? LANDED, LANDED);
  }
  const word = at < T.fly[1];
  if (!word) flip.turn[2].cancel();
  const running = word ? flip.turn : flip.turn.slice(0, 2);

  // Back from `at` on one clock. Setting the start time, rather than play(),
  // keeps a half that has already ended (the scene, edge-on) where it is
  // until the clock reaches it, so the halves meet edge-on again.
  const now = document.timeline.currentTime;
  if (now === null) return;
  running.forEach((animation) => {
    animation.pause();
    animation.currentTime = at;
    animation.playbackRate = -CLOSE_RATE;
    animation.startTime = now + at / CLOSE_RATE;
  });

  // Nothing moves before the word pops (or, once it has gone, before the
  // scene steps back), so the close is over when the clock gets there.
  const end = word ? T.pop[0] : T.shrink[0];
  // An empty animation as the timer, so it runs on the same clock.
  const clock = flip.face.animate(null, { duration: Math.max(0, (at - end) / CLOSE_RATE) });
  clock.startTime = now;
  await clock.finished.catch(() => {});
  // Reopened meanwhile: the new opening owns the scene and the back now.
  if (flip.cleared) return;
  running.forEach((animation) => animation.finish());
}

// Puts everything back at rest (the dialog is closed, or about to reopen).
export function clearFlip(flip) {
  if (!flip) return;
  flip.closing = true;
  flip.cleared = true;
  [...flip.turn, ...flip.after].forEach((animation) => animation.cancel());
  if (flip.scene) delete flip.scene.dataset.flip;
}
