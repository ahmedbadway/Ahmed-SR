import { useEffect, useState } from 'react';
import { Pause, Play } from '@phosphor-icons/react';
import { useLang } from '../i18n/LanguageProvider.jsx';
import { HAS_MUSIC, setMusicVolume, toggleMusic, useMusic } from '../hooks/useMusic.js';

// The small glass player on the Build Your Design page, where the rooftop and
// its radio are off screen. It drives the same track as the radio (see
// useMusic.js), so whatever plays on the rooftop carries on here. Until the
// track exists the radio says the music is coming, and this renders nothing.
export default function MusicPlayer() {
  return HAS_MUSIC ? <Player /> : null;
}

function Player() {
  const { t } = useLang();
  const { playing, volume } = useMusic();
  // iOS Safari ignores audio.volume (it is read-only there), so the slider
  // only shows where it can work.
  const [canSetVolume, setCanSetVolume] = useState(false);

  useEffect(() => {
    const probe = new Audio();
    probe.volume = 0.5;
    setCanSetVolume(probe.volume === 0.5);
  }, []);

  return (
    <div className="music glass-panel" role="group" aria-labelledby="music-label" data-music="">
      <button
        type="button"
        onClick={toggleMusic}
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
          onChange={(event) => setMusicVolume(Number(event.target.value))}
          aria-label={t('music.volume')}
          className="music-volume"
        />
      ) : null}
    </div>
  );
}
