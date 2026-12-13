import { useEffect, useRef, useState } from 'react';
import { useLang } from '../../i18n/LanguageProvider.jsx';
import {
  CROP,
  LAPTOP_SCREEN,
  OBJECTS,
  RADIO_DIAL,
  SCENE_HEIGHT,
  SCENE_RATIO,
  SCENE_SIZES,
  SCENE_WIDTH,
  SKY_JOIN,
  STAR_FADE,
  extraStyle,
  hitStyle,
  maskLayer,
  sceneLayer,
} from '../../data/SceneGeometry.js';
import { cameFrom, hasNavigated, setOpener } from '../../hooks/useHashRoute.js';
import { HAS_MUSIC, toggleMusic, useMusic } from '../../hooks/useMusic.js';
import { prefersReducedMotion, useReducedMotion } from '../../hooks/useReducedMotion.js';
import { dismissHint } from '../../utils/Hint.js';
import { WORDMARK } from '../Logo.jsx';
import StarSky from './StarSky.jsx';

const SCENE = sceneLayer('hero-scene');

// The intro tour's order (the radio waits until its track exists) and timing:
// it starts once the title has settled, the names arrive one after another
// and stay, and once the last has had a beat they all go together (about
// 3.3s from the first name to the last, with room between them so each
// arrival reads on its own; Ahmed, 2026-12-13).
const TOUR = OBJECTS.filter((obj) => !obj.music || HAS_MUSIC).map((obj) => obj.id);
const TOUR_START_MS = 1600;
const TOUR_STEP_MS = 1100;
const TOUR_HOLD_MS = 1600;

// Camera move into the laptop when Work opens: the screen's centre travels to
// the middle of the viewport while the stage scales up. Exit is faster than
// enter, and both are on-screen movement, so both use ease-in-out.
const ZOOM_IN_MS = 650;
const ZOOM_OUT_MS = 480;
const ZOOM_MAX = 8;
const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)';

function cameraFor(stage) {
  const r = stage.getBoundingClientRect();
  const frame = stage.parentElement.getBoundingClientRect();
  const sx = r.left + (LAPTOP_SCREEN.x / 100) * r.width;
  const sy = r.top + (LAPTOP_SCREEN.y / 100) * r.height;
  const sw = (LAPTOP_SCREEN.w / 100) * r.width;
  const sh = (LAPTOP_SCREEN.h / 100) * r.height;
  const scale = Math.min(ZOOM_MAX, Math.max(frame.width / sw, frame.height / sh) * 1.05);
  const dx = frame.left + frame.width / 2 - sx;
  const dy = frame.top + frame.height / 2 - sy;
  return `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${scale.toFixed(3)})`;
}

// The object used last. The tea opens a page rather than a panel, so the
// scene unmounts behind it; when the visitor comes back from /build, focus
// returns to the tea the way it returns to an object when its panel closes.
let lastObject = null;

export default function HeroScene({ route }) {
  const { t } = useLang();
  const stageRef = useRef(null);
  const titleRef = useRef(null);
  const scrimRef = useRef(null);
  const zoom = useRef(null);
  const sectionRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const panelOpen = route !== '/';
  const { playing } = useMusic();
  // Touch screens have no hover, so a tap on the radio shows its label for a
  // moment: what the tap did, or that the music is still on its way.
  const [radioSays, setRadioSays] = useState(false);
  const sayTimer = useRef(0);
  // Intro tour: on a new visit (the hint not yet seen) the objects light up
  // one after another with their names, so the visitor learns what each one
  // is before touching anything. How many of TOUR are showing (0 when idle).
  const [tour, setTour] = useState(0);

  useEffect(() => {
    // Names fading in and out move nothing, so reduced motion keeps the tour.
    if (panelOpen) return undefined;
    if (document.documentElement.classList.contains('hint-seen')) return undefined;
    const timers = TOUR.map((_, i) => setTimeout(() => setTour(i + 1), TOUR_START_MS + i * TOUR_STEP_MS));
    const end = TOUR_START_MS + (TOUR.length - 1) * TOUR_STEP_MS + TOUR_HOLD_MS;
    timers.push(setTimeout(() => setTour(0), end));
    return () => {
      timers.forEach(clearTimeout);
      setTour(0);
    };
  }, [panelOpen]);
  const lit = (id) => (TOUR.indexOf(id) > -1 && TOUR.indexOf(id) < tour ? '' : undefined);

  // Any panel opening counts as the first interaction with the scene.
  useEffect(() => {
    if (panelOpen) dismissHint();
  }, [panelOpen]);

  // Back from the Build Your Design page to the tea that opened it.
  useEffect(() => {
    if (route !== '/' || lastObject !== 'tea' || !cameFrom('/build')) return;
    lastObject = null;
    sectionRef.current?.querySelector('.scene-hit[data-obj="tea"]')?.focus({ preventScroll: true });
  }, [route]);

  // Laptop zoom. A deep link to #/work opens with a fade only; so does
  // reduced motion.
  useEffect(() => {
    const stage = stageRef.current;
    const scrim = scrimRef.current;
    const section = sectionRef.current;
    if (!stage || !scrim || !section) return;

    if (route === '/work') {
      if (zoom.current || !hasNavigated() || prefersReducedMotion()) return;
      const timing = { duration: ZOOM_IN_MS, easing: EASE_IN_OUT, fill: 'forwards' };
      zoom.current = [
        stage.animate([{ transform: 'none' }, { transform: cameraFor(stage) }], timing),
        scrim.animate([{ opacity: 0 }, { opacity: 1 }], timing),
      ];
      section.dataset.zoom = '';
      return;
    }

    if (zoom.current) {
      const animations = zoom.current;
      zoom.current = null;
      animations.forEach((animation) => {
        animation.updatePlaybackRate(-ZOOM_IN_MS / ZOOM_OUT_MS);
        animation.play();
      });
      // The camera is home once the reverse ends, and only then do the glows
      // and the title come back (unless Work opened again on the way out).
      Promise.all(animations.map((animation) => animation.finished))
        .then(() => {
          animations.forEach((animation) => animation.cancel());
          if (!zoom.current) delete section.dataset.zoom;
        })
        .catch(() => {});
    }
  }, [route]);

  const onObject = (event) => {
    setOpener(event.currentTarget);
    lastObject = event.currentTarget.dataset.obj;
    dismissHint();
  };

  const onRadio = () => {
    dismissHint();
    if (HAS_MUSIC) toggleMusic();
    if (!HAS_MUSIC || window.matchMedia('(hover: none)').matches) {
      setRadioSays(true);
      clearTimeout(sayTimer.current);
      sayTimer.current = setTimeout(() => setRadioSays(false), 2200);
    }
  };

  useEffect(() => () => clearTimeout(sayTimer.current), []);

  let radioLabel = t('music.soon');
  if (HAS_MUSIC) radioLabel = playing ? t('scene.radio.pause') : t('scene.radio.play');

  return (
    <section
      ref={sectionRef}
      className="scene"
      aria-labelledby="scene-title"
      data-panel={panelOpen ? '' : undefined}
      style={{
        '--scene-ratio': SCENE_RATIO,
        '--crop-x': CROP.x,
        '--crop-w': CROP.w,
        '--zoom-x': `${LAPTOP_SCREEN.x}%`,
        '--zoom-y': `${LAPTOP_SCREEN.y}%`,
        '--star-floor': `${STAR_FADE.to}%`,
        '--sky-join': `${SKY_JOIN}%`,
      }}
    >
      {/* ONE container, ONE transform: the scene, the stars and the five
          glow layers all live in the stage and move together. */}
      <div ref={stageRef} className="scene-stage">
        <img
          className="scene-img"
          src={SCENE.src}
          srcSet={SCENE.srcSet}
          sizes={SCENE_SIZES}
          width={SCENE_WIDTH}
          height={SCENE_HEIGHT}
          alt={t('scene.alt')}
          // React 18 does not know the camelCase prop and would warn; the
          // lowercase attribute passes straight through to the HTML.
          // eslint-disable-next-line react/no-unknown-property
          fetchpriority="high"
        />
        <span className="scene-join" aria-hidden="true" />
        <StarSky paused={panelOpen} reduceMotion={reduceMotion} titleRef={titleRef} stageRef={stageRef} />

        {OBJECTS.map((obj) =>
          obj.music ? (
            // The radio plays and stops the music (useMusic.js) instead of
            // opening a route. Before the track exists it stays reachable and
            // says so, but does nothing.
            <button
              key={obj.id}
              type="button"
              className="scene-hit"
              data-obj={obj.id}
              data-music=""
              data-says={radioSays ? '' : undefined}
              data-lit={lit(obj.id)}
              aria-disabled={HAS_MUSIC ? undefined : 'true'}
              onClick={onRadio}
              style={hitStyle(obj)}
            >
              <span className="scene-label" data-side={obj.label.side}>
                {radioLabel}
              </span>
            </button>
          ) : (
            <a
              key={obj.id}
              href={`#${obj.route}`}
              className="scene-hit"
              data-obj={obj.id}
              data-lit={lit(obj.id)}
              onClick={onObject}
              style={hitStyle(obj)}
            >
              {obj.extras?.map((rect, i) => (
                <span key={i} className="scene-hit-extra" aria-hidden="true" style={extraStyle(rect)} />
              ))}
              <span className="scene-label" data-side={obj.label.side}>
                {t(obj.labelKey)}
              </span>
            </a>
          )
        )}

        {/* Glow-only layers: each cutout's outline, lit with a drop-shadow,
            with the cutout itself masked away so only the halo shows. The
            hit links come first in the DOM so `~` can light them up. */}
        {OBJECTS.map((obj) => {
          const mask = maskLayer(`hero-${obj.id}`);
          return (
            <span
              key={obj.id}
              className="scene-glow"
              data-obj={obj.id}
              data-on={obj.music && playing ? '' : undefined}
              data-lit={lit(obj.id)}
              data-waiting={obj.music && !HAS_MUSIC ? '' : undefined}
              aria-hidden="true"
            >
              <img
                src={mask}
                width={SCENE_WIDTH}
                height={SCENE_HEIGHT}
                alt=""
                decoding="async"
                style={{
                  WebkitMaskImage: `linear-gradient(#000 0 0), url("${mask}")`,
                  maskImage: `linear-gradient(#000 0 0), url("${mask}")`,
                }}
              />
            </span>
          );
        })}

        {/* The radio's tuning window warms up while the music plays. */}
        {HAS_MUSIC ? (
          <span
            className="scene-dial"
            data-on={playing ? '' : undefined}
            aria-hidden="true"
            style={{
              left: `${RADIO_DIAL.x - RADIO_DIAL.w}%`,
              top: `${RADIO_DIAL.y - RADIO_DIAL.h}%`,
              width: `${RADIO_DIAL.w * 2}%`,
              height: `${RADIO_DIAL.h * 2}%`,
            }}
          >
            <span />
          </span>
        ) : null}
      </div>

      <div ref={scrimRef} className="scene-scrim" aria-hidden="true" />

      {/* The name stays the page's h1 (what people search for), set as a
          gold signature; the line under it is the headline the eye reads. */}
      <div ref={titleRef} className="scene-title">
        <h1 id="scene-title" className="scene-name font-display">
          <span lang="en" dir="ltr">
            {WORDMARK}
          </span>
        </h1>
        <p className="scene-line font-display">
          <span>{t('scene.invite')}</span> <span>{t('scene.offer')}</span>
        </p>
        <p className="scene-hint">
          <span className="scene-hint-inner">
            <span className="scene-hint-dot" aria-hidden="true" />
            {t('scene.hint')}
          </span>
        </p>
      </div>
    </section>
  );
}
