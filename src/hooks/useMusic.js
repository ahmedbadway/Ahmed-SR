import { useSyncExternalStore } from 'react';

// The site's one ambient track, shared by the radio on the rooftop and the
// small player on the Build Your Design page, so the music carries on from
// one to the other. The track is public/audio/ambient.mp3, and
// __HAS_AMBIENT__ (vite.config.js) says whether it existed at build time.
// Until it does, nothing here ever loads or plays, so the missing file costs
// no request and no console error.
export const HAS_MUSIC = __HAS_AMBIENT__;

const KEY = 'ab-music';
const SRC = `${import.meta.env.BASE_URL}audio/ambient.mp3`;
const DEFAULT_VOLUME = 0.6;
const FADE_IN_MS = 700;
const FADE_OUT_MS = 260;

// The audio element is made on the first play, inside the tap that asks for
// it, so the track downloads nothing before the visitor wants it.
let audio = null;
let fade = 0;
// Each play gets a number, so a play that fails after the visitor already
// paused (or played again) cannot overwrite the newer choice.
let attempt = 0;

const SERVER_STATE = { playing: false, volume: DEFAULT_VOLUME };
let state = SERVER_STATE;
const listeners = new Set();

function update(next) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readStored() {
  try {
    const value = JSON.parse(window.localStorage.getItem(KEY) || 'null');
    const volume = Number(value?.volume);
    return {
      playing: value?.playing === true,
      volume: Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : DEFAULT_VOLUME,
    };
  } catch {
    return { playing: false, volume: DEFAULT_VOLUME };
  }
}

function store(playing, volume) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ playing, volume }));
  } catch {
    /* storage disabled: the choice lasts for this visit only */
  }
}

function ramp(to, ms, done) {
  cancelAnimationFrame(fade);
  if (!audio) return;
  const from = audio.volume;
  const start = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - start) / ms);
    audio.volume = from + (to - from) * p;
    if (p < 1) fade = requestAnimationFrame(step);
    else done?.();
  };
  fade = requestAnimationFrame(step);
}

// The control shows "playing" at once (the radio's dial lights up while the
// track is still loading) and steps back if the browser refuses to play.
export function playMusic(volume = state.volume) {
  if (!HAS_MUSIC) return;
  if (!audio) {
    audio = new Audio(SRC);
    audio.loop = true;
  }
  cancelAnimationFrame(fade);
  audio.volume = 0;
  const mine = ++attempt;
  update({ playing: true, volume });
  audio
    .play()
    .then(() => {
      if (mine !== attempt) return;
      store(true, volume);
      ramp(volume, FADE_IN_MS);
    })
    .catch(() => {
      if (mine === attempt) update({ playing: false });
    });
}

export function pauseMusic() {
  attempt++;
  update({ playing: false });
  store(false, state.volume);
  ramp(0, FADE_OUT_MS, () => audio?.pause());
}

export function toggleMusic() {
  if (state.playing) pauseMusic();
  else playMusic();
}

export function setMusicVolume(volume) {
  update({ volume });
  store(state.playing, volume);
  if (audio && state.playing) {
    cancelAnimationFrame(fade);
    audio.volume = volume;
  }
}

export function useMusic() {
  return useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
}

// Restores the last choice, once, after the first render (the prerendered
// page never knows it). Nothing plays on load: if the music was on last time,
// it comes back with the visitor's first tap or key press, which browsers
// require anyway. A first touch on a music control ([data-music]) is the
// visitor taking over, so it cancels the comeback. Returns the cleanup.
export function resumeMusicLater() {
  if (!HAS_MUSIC) return () => {};
  const stored = readStored();
  update({ volume: stored.volume });
  if (!stored.playing) return () => {};

  const stop = () => {
    window.removeEventListener('pointerdown', resume, true);
    window.removeEventListener('keydown', resume, true);
  };
  function resume(event) {
    stop();
    if (event.target instanceof Element && event.target.closest('[data-music]')) return;
    if (!state.playing) playMusic(stored.volume);
  }
  window.addEventListener('pointerdown', resume, true);
  window.addEventListener('keydown', resume, true);
  return stop;
}
