import { LAPTOP_GLASS, LAPTOP_SCREEN } from '../data/SceneGeometry.js';

// The camera move into the laptop when Work opens. HeroScene flies the stage
// in; Work's dive (WorkRail.js) flies the site on the laptop's screen with the
// very same move, then opens it out into the page once the camera lands.
// Exit is faster than enter, and both are on-screen movement, so both ease in
// and out.
export const ZOOM_IN_MS = 650;
export const ZOOM_OUT_MS = 480;
const ZOOM_EASE = 'cubic-bezier(0.77, 0, 0.175, 1)';
export const ZOOM_TIMING = { duration: ZOOM_IN_MS, easing: ZOOM_EASE, fill: 'forwards' };
const ZOOM_MAX = 8;

// The camera's move, read from the stage's own layout box (so it is the same
// whatever transform the stage is running). The stage's transform-origin is
// the screen's centre (HeroScene), so `transform` brings the screen to the
// middle of the frame, scaled until it fills it (capped, so a phone's small
// screen does not blow the picture up past what it can hold). Also, in
// viewport pixels: where the screen's centre ends, and the glass's corners
// once the camera has landed.
function zoomInto(stage) {
  const frame = stage.parentElement.getBoundingClientRect();
  const box = getComputedStyle(stage);
  const width = parseFloat(box.width);
  const height = parseFloat(box.height);
  const left = frame.left + parseFloat(box.left);
  const top = frame.top + parseFloat(box.top);
  const w = (LAPTOP_SCREEN.w / 100) * width;
  const h = (LAPTOP_SCREEN.h / 100) * height;
  const cx = left + (LAPTOP_SCREEN.x / 100) * width;
  const cy = top + (LAPTOP_SCREEN.y / 100) * height;
  const scale = +Math.min(ZOOM_MAX, Math.max(frame.width / w, frame.height / h) * 1.05).toFixed(3);
  const dx = +(frame.left + frame.width / 2 - cx).toFixed(1);
  const dy = +(frame.top + frame.height / 2 - cy).toFixed(1);
  return {
    transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
    scale,
    dx,
    dy,
    focus: { x: cx + dx, y: cy + dy },
    glass: LAPTOP_GLASS.map(([x, y]) => [
      cx + dx + (left + (x / 100) * width - cx) * scale,
      cy + dy + (top + (y / 100) * height - cy) * scale,
    ]),
  };
}

// The flight in progress: the stage's animation and its move. Work's dive
// reads it to fly with the camera; the way out clears it.
let flight = null;

export function flyInto(stage) {
  const move = zoomInto(stage);
  const animation = stage.animate([{ transform: 'none' }, { transform: move.transform }], ZOOM_TIMING);
  flight = { animation, ...move };
  return animation;
}

export function currentFlight() {
  return flight;
}

export function endFlight() {
  flight = null;
}
