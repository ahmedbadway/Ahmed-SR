import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from '@phosphor-icons/react';
import { useLang } from '../i18n/LanguageProvider.jsx';

// Ambient music, off by default. The player only exists when
// public/audio/ambient.mp3 existed at build time (__HAS_AMBIENT__, set in
// vite.config.js), so a missing file costs no request and shows nothing.
export default function MusicPlayer() {
  return __HAS_AMBIENT__ ? <Player /> : null;
}

const KEY = 'ab-music';
const SRC = `${import.meta.env.BASE_URL}audio/ambient.mp3`;
const DEFAULT_VOLUME = 0.6;
const FADE_IN_MS = 700;
const FADE_OUT_MS = 260;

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

function Player() {
  const { t } = useLang();
  const audioRef = useRef(null);
  const rootRef = useRef(null);
  const fade = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);
  // iOS Safari ignores audio.volume (it is read-only there), so the slider
  // only shows where it can work.
  const [canSetVolume, setCanSetVolume] = useState(false);

  const ramp = (to, ms, done) => {
    const audio = audioRef.current;
    cancelAnimationFrame(fade.current);
    if (!audio) return;
    const from = audio.volume;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / ms);
      audio.volume = from + (to - from) * p;
      if (p < 1) fade.current = requestAnimationFrame(step);
      else done?.();
    };
    fade.current = requestAnimationFrame(step);
  };

  const play = (target = volume) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0;
    audio
      .play()
      .then(() => {
        setPlaying(true);
        store(true, target);
        ramp(target, FADE_IN_MS);
      })
      .catch(() => setPlaying(false));
  };

  const pause = () => {
    setPlaying(false);
    store(false, volume);
    ramp(0, FADE_OUT_MS, () => audioRef.current?.pause());
  };

  // Restore the last choice after mount (the server render never knows it).
  // Nothing plays on load: if the music was on last time, it resumes with the
  // visitor's first tap or key press, which browsers require anyway.
  useEffect(() => {
    const probe = new Audio();
    probe.volume = 0.5;
    setCanSetVolume(probe.volume === 0.5);

    const stored = readStored();
    setVolume(stored.volume);
    if (!stored.playing) return undefined;

    const resume = (event) => {
      if (rootRef.current?.contains(event.target)) return; // the button handles itself
      window.removeEventListener('pointerdown', resume, true);
      window.removeEventListener('keydown', resume, true);
      play(stored.volume);
    };
    window.addEventListener('pointerdown', resume, true);
    window.addEventListener('keydown', resume, true);
    return () => {
      window.removeEventListener('pointerdown', resume, true);
      window.removeEventListener('keydown', resume, true);
    };
    // play is stable enough here: it only reads refs and the stored volume.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => cancelAnimationFrame(fade.current), []);

  const onVolume = (event) => {
    const next = Number(event.target.value);
    setVolume(next);
    store(playing, next);
    if (audioRef.current && playing) {
      cancelAnimationFrame(fade.current);
      audioRef.current.volume = next;
    }
  };

  return (
    <div ref={rootRef} className="music glass-panel" role="group" aria-labelledby="music-label">
      <button
        type="button"
        onClick={() => (playing ? pause() : play())}
        aria-label={playing ? t('music.pause') : t('music.play')}
        className="music-toggle"
      >
        {playing ? (
          <Pause size={16} weight="fill" aria-hidden="true" />
        ) : (
          <Play size={16} weight="fill" aria-hidden="true" />
        )}
      </button>
      <span id="music-label" className="music-label">
        {t('music.label')}
      </span>
      <span className="music-bars" data-on={playing ? '' : undefined} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {canSetVolume ? (
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={volume}
          onChange={onVolume}
          aria-label={t('music.volume')}
          className="music-volume"
        />
      ) : null}
      <audio ref={audioRef} src={SRC} preload="none" loop />
    </div>
  );
}
