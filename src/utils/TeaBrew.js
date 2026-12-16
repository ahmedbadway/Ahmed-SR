import { CUBE_SIZE, CUBE_SPOTS, CUBE_SRC, GLASS, LEAVES, SPOON } from '../data/TeaGeometry.js';
import { playTeaSound } from './TeaSounds.js';

// What happens in the tea glass between two of its pictures (TeaGlass.jsx).
// The glass rests on one picture (the CSS shows the picture for its level);
// a brew runs over it as Web Animations: the leaves fall, the cubes drop,
// the mint goes in, the hot water pours and the tea rises, the spoon stirs.
// Once every animation has played they are cancelled and the resting picture
// takes over, the same look, like utils/AboutFlip.js does.
//
// Every step returns a promise for the moment the page can ask the next
// question (the rest of the brew, the spoon leaving say, carries on).
//
// Reduced motion keeps what is only light and drops what travels: the
// pictures cross-fade, the steam fades in, and a change to a finished tea is
// a soft glow instead of a cube splashing in.

const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'; // --ease-out
const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)'; // --ease-in-out
const GRAVITY = 'cubic-bezier(0.55, 0, 1, 0.45)';
const LEAF_FALL = 'cubic-bezier(0.5, 0, 0.9, 0.5)';
const TEA_RISE = 'cubic-bezier(0.3, 0.55, 0.4, 1)';

// The timeline, in ms from the tap. The ingredient arrives once the bubble
// has flown into the glass (TeaRing.jsx).
const T = {
  arrive: 400,
  leafStep: 22, // between two leaves
  leafFall: 550,
  leafFade: 150,
  cubeStep: 280, // between two cubes
  cubeFall: 450,
  cubeBounce: 150,
  mint: 600, // the mint fades in
  pour: 800, // after the mint starts
  stream: 250, // the stream reaches the bottom
  rise: [250, 1900], // the tea rises (from the pour)
  streamOff: [1750, 2000],
  steam: [1400, 2400],
  stir: 3400, // after the tap
  stroke: 300,
};

const pct = (fraction) => `${(fraction * 100).toFixed(3)}%`;
const move = (x, y, turn = 0, scale = 1) =>
  `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${turn}deg) scale(${scale})`;

// --- runs -------------------------------------------------------------------

// One brew at a time: a new one (or the page closing) ends the last at once.
function begin(rig) {
  stopBrew(rig);
  const run = { animations: [], pieces: [] };
  rig.run = run;
  const { offsetWidth: w, offsetHeight: h } = rig.root;
  return { run, w, h };
}

function add(run, element, keyframes, options) {
  const animation = element.animate(keyframes, { fill: 'both', ...options });
  run.animations.push(animation);
  return animation;
}

function piece(rig, run, tag, className) {
  const element = document.createElement(tag);
  element.className = className;
  element.setAttribute('aria-hidden', 'true');
  rig.fx.append(element);
  run.pieces.push(element);
  return element;
}

// Resolves at `at` ms on the animations' own clock (an empty animation as the
// timer): true, or false if the brew was stopped before then.
function moment(rig, run, at) {
  const timer = rig.root.animate(null, { duration: at });
  run.animations.push(timer);
  return timer.finished.then(
    () => true,
    () => false
  );
}

// Once everything has played: back to the resting pictures.
function settle(rig, run) {
  Promise.all(run.animations.map((animation) => animation.finished))
    .catch(() => {})
    .then(() => {
      if (rig.run !== run) return;
      rig.run = null;
      clear(run);
    });
}

// Every step ends here, once all its animations are added: the moment the
// page can ask on, then the clean-up, which waits for that moment too so it
// can never cut it short.
function finish(rig, run, at) {
  const ready = moment(rig, run, at);
  settle(rig, run);
  return ready;
}

function clear(run) {
  run.animations.forEach((animation) => animation.cancel());
  run.pieces.forEach((element) => element.remove());
}

// Ends the running brew where it would have ended (the page closed, or a new
// brew started): its pieces go, and the glass shows its resting picture.
export function stopBrew(rig) {
  if (!rig?.run) return;
  const { run } = rig;
  rig.run = null;
  clear(run);
}

// --- pictures ---------------------------------------------------------------

// From one picture to the next. The new one is held hidden until `at`, the
// old one shown, so the resting styles (already the new level) never flash.
function crossfade(rig, run, from, to, at, duration) {
  if (from === to) return;
  const timing = { delay: at, duration, easing: 'ease' };
  add(run, rig.pictures[from], [{ opacity: 1 }, { opacity: 0 }], timing);
  add(run, rig.pictures[to], [{ opacity: 0 }, { opacity: 1 }], timing);
}

// A picture that comes in at `at`, stays, and goes at `outAt`: one animation,
// so its two fades never fight over the same property.
function fadeThrough(rig, run, level, at, inMs, outAt, outMs) {
  const total = outAt + outMs - at;
  add(
    run,
    rig.pictures[level],
    [{ opacity: 0 }, { opacity: 1, offset: inMs / total }, { opacity: 1, offset: (outAt - at) / total }, { opacity: 0 }],
    { delay: at, duration: total }
  );
}

// --- the steps --------------------------------------------------------------

// The website type: dry tea falls into the glass.
function leaves(rig, { from, to, reduce }) {
  const { run, w, h } = begin(rig);
  playTeaSound('leaves', T.arrive);
  if (reduce) {
    crossfade(rig, run, from, to, 0, 450);
    return finish(rig, run, 500);
  }
  let last = 0;
  for (let k = 0; k < LEAVES.count; k++) {
    const leaf = piece(rig, run, 'span', 'tea-leaf');
    if (k % 2) leaf.dataset.dark = '';
    const size = Math.max(2, w * (k % 3 ? 0.0075 : 0.01));
    leaf.style.width = `${size.toFixed(1)}px`;
    leaf.style.height = leaf.style.width;
    const ax = (GLASS.mouth + (((k * 29) % 30) / 30 - 0.5) * LEAVES.fromSpread) * w;
    const ay = (LEAVES.fromY - (k % 5) * (14 / 555)) * h;
    const bx = (GLASS.mouth + (((k * 53) % 110) / 110 - 0.5) * LEAVES.toSpread) * w;
    const by = (LEAVES.toY + (k % 4) * (6 / 555)) * h;
    const delay = T.arrive + k * T.leafStep;
    add(run, leaf, [{ transform: move(ax, ay) }, { transform: move(bx, by) }], {
      delay,
      duration: T.leafFall,
      easing: LEAF_FALL,
    });
    const total = T.leafFall + T.leafFade;
    add(run, leaf, [{ opacity: 0 }, { opacity: 1, offset: 30 / total }, { opacity: 1, offset: T.leafFall / total }, { opacity: 0 }], {
      delay,
      duration: total,
    });
    last = delay + T.leafFall;
  }
  crossfade(rig, run, from, to, T.arrive + T.leafFall, 450);
  return finish(rig, run, Math.max(last, T.arrive + T.leafFall + 450) - 100);
}

// The size: that many sugar cubes drop in, one after another.
function sugar(rig, { from, to, cubes, reduce }) {
  const { run, w, h } = begin(rig);
  const count = Math.max(1, Math.min(cubes, CUBE_SPOTS.length));
  const landed = T.arrive + (count - 1) * T.cubeStep + T.cubeFall + T.cubeBounce;
  const pictureAt = landed + 150;
  for (let i = 0; i < count; i++) {
    const [fx, fy, turn] = CUBE_SPOTS[i];
    const cube = piece(rig, run, 'img', 'tea-cube');
    cube.src = CUBE_SRC;
    cube.alt = '';
    cube.style.width = `${(CUBE_SIZE * w).toFixed(1)}px`;
    const x = fx * w;
    const y = fy * h;
    const start = T.arrive + i * T.cubeStep;
    if (!reduce) {
      const total = T.cubeFall + T.cubeBounce;
      add(
        run,
        cube,
        [
          { transform: move(x, -0.22 * h, turn - 40), easing: GRAVITY },
          { transform: move(x, y, turn), offset: T.cubeFall / total, easing: EASE_OUT },
          { transform: move(x, y - 6, turn + 4), offset: (T.cubeFall + 70) / total, easing: 'ease-in' },
          { transform: move(x, y, turn + 4) },
        ],
        { delay: start, duration: total }
      );
    } else {
      cube.style.transform = move(x, y, turn);
    }
    const shown = pictureAt + 400 - start;
    add(
      run,
      cube,
      [{ opacity: 0 }, { opacity: 1, offset: (reduce ? 250 : 10) / shown }, { opacity: 1, offset: (pictureAt - start) / shown }, { opacity: 0 }],
      { delay: start, duration: shown }
    );
    playTeaSound('cube', start + (reduce ? 0 : T.cubeFall));
  }
  crossfade(rig, run, from, to, pictureAt, 400);
  return finish(rig, run, pictureAt + 300);
}

// The style: mint goes in, the hot water pours and the tea rises, then the
// spoon stirs.
function water(rig, { from, reduce }) {
  const { run, w, h } = begin(rig);
  if (reduce) {
    // The finished tea fades in over the mint, which only goes once the tea
    // is in: the tea's picture lies on top of the others (index.css).
    add(run, rig.pictures[from], [{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease' });
    fadeThrough(rig, run, 'mint', 0, 400, 1200, 300);
    add(run, rig.pictures.full, [{ opacity: 0 }, { opacity: 1 }], { delay: 500, duration: 700, easing: 'ease' });
    add(run, rig.steam, [{ opacity: 0 }, { opacity: 1 }], { delay: 900, duration: 800, easing: 'ease' });
    playTeaSound('pour', 300);
    return finish(rig, run, 1200);
  }

  const mintAt = T.arrive;
  const pourAt = mintAt + T.pour;
  const doneAt = pourAt + T.rise[1] + 200;
  // The mint comes in over the sugar, stays under the rising tea, then gives
  // way to it.
  add(run, rig.pictures[from], [{ opacity: 1 }, { opacity: 0 }], { delay: mintAt, duration: T.mint, easing: 'ease' });
  fadeThrough(rig, run, 'mint', mintAt, T.mint, doneAt, 400);

  // The stream of hot water, from above the glass down to the bottom. Its end
  // then rides up with the tea, so it never shows through the tea.
  const STREAM_TOP = -0.3;
  const stream = piece(rig, run, 'span', 'tea-stream');
  stream.style.left = pct(GLASS.mouth);
  stream.style.top = pct(STREAM_TOP);
  stream.style.height = pct(GLASS.teaBottom - STREAM_TOP);
  add(run, stream, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], {
    delay: pourAt,
    duration: T.stream,
    easing: 'ease-in',
  });
  const underTea = (GLASS.teaBottom - GLASS.teaTop) / (GLASS.teaBottom - STREAM_TOP);
  add(run, stream, [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: `inset(0 0 ${pct(underTea)} 0)` }], {
    delay: pourAt + T.rise[0],
    duration: T.rise[1] - T.rise[0],
    easing: TEA_RISE,
  });
  add(run, stream, [{ opacity: 1 }, { opacity: 0 }], {
    delay: pourAt + T.streamOff[0],
    duration: T.streamOff[1] - T.streamOff[0],
  });
  playTeaSound('pour', pourAt);

  // The tea rises from the bottom of the glass to the top.
  const inset = (fraction) => `inset(${pct(fraction)} 0 0 0)`;
  const riseTotal = T.rise[1] + 200;
  add(
    run,
    rig.pictures.full,
    [
      { clipPath: inset(1) },
      { clipPath: inset(GLASS.teaBottom), offset: T.rise[0] / riseTotal, easing: TEA_RISE },
      { clipPath: inset(GLASS.teaTop), offset: T.rise[1] / riseTotal },
      { clipPath: inset(0) },
    ],
    { delay: pourAt, duration: riseTotal }
  );
  add(run, rig.steam, [{ opacity: 0 }, { opacity: 1 }], {
    delay: pourAt + T.steam[0],
    duration: T.steam[1] - T.steam[0],
    easing: 'ease',
  });

  const ready = stir(rig, run, { w, h }, T.stir, SPOON.strokes);
  return finish(rig, run, ready);
}

// The spoon dips in, stirs, and leaves. Returns when it starts to leave.
function stir(rig, run, { w, h }, at, strokes) {
  const [rx, ry] = SPOON.rest;
  const pose = (x, y, turn) => `translate(${((x - rx) * w).toFixed(1)}px, ${((y - ry) * h).toFixed(1)}px) rotate(${turn}deg)`;
  const frames = [
    { at: 0, transform: pose(...SPOON.from, SPOON.angle), opacity: 0 },
    { at: 150, transform: pose(...SPOON.from, SPOON.angle), opacity: 1, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' },
    { at: 600, transform: pose(rx, ry, SPOON.angle), opacity: 1, easing: EASE_IN_OUT },
  ];
  let t = 600;
  strokes.forEach(([x, turn], k) => {
    t += T.stroke;
    frames.push({ at: t, transform: pose(x, ry + (k % 2 ? 5 / 555 : 0), turn), opacity: 1, easing: EASE_IN_OUT });
    if (k < strokes.length - 1) playTeaSound('clink', at + t);
  });
  const leaving = t + 150;
  frames.push(
    { at: leaving, transform: pose(rx, ry, SPOON.angle), opacity: 1, easing: 'cubic-bezier(0.5, 0, 0.7, 0.4)' },
    { at: leaving + 700, transform: pose(SPOON.from[0] + 10 / 565, SPOON.from[1], SPOON.angle + 2), opacity: 1 },
    { at: leaving + 850, transform: pose(SPOON.from[0] + 10 / 565, SPOON.from[1], SPOON.angle + 2), opacity: 0 }
  );
  const total = leaving + 850;
  const keyframes = frames.map(({ at: time, ...frame }) => ({ ...frame, offset: time / total }));
  rig.spoon.forEach((spoon) => add(run, spoon, keyframes, { delay: at, duration: total }));
  return at + leaving;
}

// A change to a finished tea: what was changed drops into it (dry tea or a
// cube) with a ripple, or the spoon gives it another stir (the style).
function intoTea(rig, { what, reduce }) {
  const { run, w, h } = begin(rig);
  if (reduce) {
    add(run, rig.glow, [{ opacity: 0.7 }, { opacity: 1 }, { opacity: 0.7 }], { duration: 900, easing: 'ease' });
    return finish(rig, run, 450);
  }
  if (what === 'stir') {
    const ready = stir(rig, run, { w, h }, T.arrive, SPOON.strokes.slice(2));
    return finish(rig, run, ready);
  }

  const x = GLASS.mouth * w;
  const surface = GLASS.surface * h;
  const landAt = T.arrive + (what === 'cube' ? T.cubeFall : T.leafFall);
  if (what === 'cube') {
    const cube = piece(rig, run, 'img', 'tea-cube');
    cube.src = CUBE_SRC;
    cube.alt = '';
    cube.style.width = `${(CUBE_SIZE * w).toFixed(1)}px`;
    add(
      run,
      cube,
      [
        { transform: move(x, -0.22 * h, -34), opacity: 1, easing: GRAVITY },
        { transform: move(x, surface, 6), opacity: 1, offset: 0.43, easing: EASE_OUT },
        { transform: move(x, surface + 3, 12), opacity: 1, offset: 0.48, easing: 'ease-in' },
        { transform: move(x + 4, surface + 0.3 * h, 26, 0.9), opacity: 0 },
      ],
      { delay: T.arrive, duration: 1050 }
    );
    playTeaSound('cube', landAt);
  } else {
    for (let k = 0; k < 8; k++) {
      const leaf = piece(rig, run, 'span', 'tea-leaf');
      if (k % 2) leaf.dataset.dark = '';
      const size = Math.max(2, w * 0.0085);
      leaf.style.width = `${size.toFixed(1)}px`;
      leaf.style.height = leaf.style.width;
      const ax = (GLASS.mouth + (((k * 7) % 8) / 8 - 0.5) * LEAVES.fromSpread) * w;
      const bx = (GLASS.mouth + (((k * 5) % 8) / 8 - 0.5) * 0.18) * w;
      add(
        run,
        leaf,
        [
          { transform: move(ax, LEAVES.fromY * h), opacity: 0, easing: LEAF_FALL },
          { transform: move(bx, surface), opacity: 1, offset: 0.7 },
          { transform: move(bx, surface + 0.04 * h), opacity: 0 },
        ],
        { delay: T.arrive + k * 30, duration: T.leafFall / 0.7 }
      );
    }
    playTeaSound('leaves', T.arrive);
  }

  const ripple = piece(rig, run, 'span', 'tea-ripple');
  ripple.style.left = pct(GLASS.mouth);
  ripple.style.top = pct(GLASS.surface);
  add(
    run,
    ripple,
    [
      { transform: 'translate(-50%, -50%) scale(0.2)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(0.3)', opacity: 0.9, offset: 0.03 },
      { transform: 'translate(-50%, -50%) scale(1.3)', opacity: 0 },
    ],
    { delay: landAt - 20, duration: 680, easing: 'ease-out' }
  );
  return finish(rig, run, landAt + 350);
}

// What a pick does to the glass. `from` and `to` are the glass's pictures
// (LEVELS in TeaGeometry.js) before and after it.
export function brew(rig, question, { from, to, cubes = 1, reduce = false }) {
  if (from === 'full') {
    const what = { type: 'leaves', size: 'cube', style: 'stir' }[question];
    return intoTea(rig, { what, reduce });
  }
  if (question === 'type') return leaves(rig, { from, to, reduce });
  if (question === 'size') return sugar(rig, { from, to, cubes, reduce });
  return water(rig, { from, reduce });
}
