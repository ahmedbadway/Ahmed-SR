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
  TEA_TABLE,
  extraStyle,
  hitStyle,
  maskLayer,
  sceneLayer,
} from '../../data/SceneGeometry.js';
import { hasNavigated, setOpener } from '../../hooks/useHashRoute.js';
import { HAS_MUSIC, toggleMusic, useMusic } from '../../hooks/useMusic.js';
import { prefersReducedMotion, useReducedMotion } from '../../hooks/useReducedMotion.js';
import { dismissHint } from '../../utils/Hint.js';
import { ZOOM_IN_MS, ZOOM_OUT_MS, ZOOM_TIMING, endFlight, flyInto } from '../../utils/LaptopZoom.js';
import { warmWork } from '../../utils/WorkRail.js';
import { WORDMARK } from '../Logo.jsx';
import { warmTea } from '../tea/loadTea.js';
import StarSky from './StarSky.jsx';

const SCENE = sceneLayer('hero-scene');

// The intro loop (Ahmed, 2026-12-13): one name at a time, in this order. Each
// pops up in its bubble as its object lights, holds, goes, and only then does
// the next arrive; after the radio it starts again from "About me", for as long
// as the scene is on screen. It waits while the visitor points at or focuses
// an object, so two names never show at once.
const TOUR = ['me', 'tea', 'laptop', 'phone', 'radio'];
const TOUR_START_MS = 1600; // after the title has settled
const TOUR_SHOW_MS = 2200; // on screen, the 400ms pop included
const TOUR_GAP_MS = 550; // dark between two names (the bubble leaves in 180ms)
const TOUR_REST_MS = 1200; // a longer breath before the loop starts over
const TOUR_RESUME_MS = 900; // back after a hover, a focus or a closed panel

export default function HeroScene({ route, teaMissed }) {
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
  // Intro loop: which of TOUR is lit (-1 between names), and whether the
  // visitor is pointing at or keyboard-focusing an object, which holds it.
  const [tour, setTour] = useState(-1);
  const [hovering, setHovering] = useState(false);
  const [focusing, setFocusing] = useState(false);
  const nextName = useRef(0);
  const tourStarted = useRef(false);
  // The tea's name also gives way for a moment when its page did not open
  // (useTeaPanel.js), and that has to be the only name on screen too.
  const held = hovering || focusing || radioSays || teaMissed;

  useEffect(() => {
    // Reduced motion keeps the loop: there the names only fade.
    if (panelOpen || held) return undefined;
    let timer = 0;
    const show = () => {
      const i = nextName.current;
      // Advance now, so a hold in the middle of a name moves on to the next.
      nextName.current = (i + 1) % TOUR.length;
      setTour(i);
      timer = setTimeout(() => {
        setTour(-1);
        timer = setTimeout(show, TOUR_GAP_MS + (nextName.current === 0 ? TOUR_REST_MS : 0));
      }, TOUR_SHOW_MS);
    };
    timer = setTimeout(show, tourStarted.current ? TOUR_RESUME_MS : TOUR_START_MS);
    tourStarted.current = true;
    return () => {
      clearTimeout(timer);
      setTour(-1);
    };
  }, [panelOpen, held]);
  const lit = (id) => (TOUR[tour] === id ? '' : undefined);

  // Mouse only: a tap opens a panel anyway. Keyboard focus only when it is
  // visible, so focus handed back to an object after a mouse close does not
  // freeze the loop. Going for the tea or the laptop (a pointer over it, a
  // finger on it, or focus) fetches what it opens before the tap lands: the
  // tea page, or the first site the laptop's screen plays.
  const warm = (target) => {
    if (target.closest('.scene-hit[data-obj="tea"]')) warmTea();
    if (target.closest('.scene-hit[data-obj="laptop"]')) warmWork();
  };
  const onPointerOver = (event) => {
    warm(event.target);
    if (event.pointerType === 'mouse') setHovering(Boolean(event.target.closest('.scene-hit')));
  };
  const onFocus = (event) => {
    warm(event.target);
    setFocusing(Boolean(event.target.closest('.scene-hit')) && event.target.matches(':focus-visible'));
  };

  // Any panel opening counts as the first interaction with the scene.
  useEffect(() => {
    if (panelOpen) dismissHint();
  }, [panelOpen]);

  // Laptop zoom (utils/LaptopZoom.js): the camera flies into the screen and
  // Work dives through it. A deep link to #/work opens with a fade only; so
  // does reduced motion.
  useEffect(() => {
    const stage = stageRef.current;
    const scrim = scrimRef.current;
    const section = sectionRef.current;
    if (!stage || !scrim || !section) return;

    if (route === '/work') {
      if (zoom.current || !hasNavigated() || prefersReducedMotion()) return;
      zoom.current = [flyInto(stage), scrim.animate([{ opacity: 0 }, { opacity: 1 }], ZOOM_TIMING)];
      section.dataset.zoom = '';
      return;
    }

    if (zoom.current) {
      const animations = zoom.current;
      zoom.current = null;
      endFlight();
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
      onPointerOver={onPointerOver}
      onPointerLeave={() => setHovering(false)}
      onFocus={onFocus}
      onBlur={() => setFocusing(false)}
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
        {/* The table without the tea glass, shown while the glass is off it
            on the tea page (.scene[data-tea], set by utils/TeaLift.js). */}
        <img
          className="scene-table"
          src={TEA_TABLE.src}
          alt=""
          aria-hidden="true"
          decoding="async"
          style={{
            left: `${TEA_TABLE.x}%`,
            top: `${TEA_TABLE.y}%`,
            width: `${TEA_TABLE.w}%`,
            height: `${TEA_TABLE.h}%`,
          }}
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
              <span className="scene-label font-display" data-below={obj.label.below ? '' : undefined}>
                {radioLabel}
              </span>
            </button>
          ) : (
            <a
              key={obj.id}
              href={`#${obj.route}`}
              className="scene-hit"
              data-obj={obj.id}
              data-says={obj.id === 'tea' && teaMissed ? '' : undefined}
              data-lit={lit(obj.id)}
              onClick={onObject}
              style={hitStyle(obj)}
            >
              {obj.extras?.map((rect, i) => (
                <span key={i} className="scene-hit-extra" aria-hidden="true" style={extraStyle(rect)} />
              ))}
              <span className="scene-label font-display" data-below={obj.label.below ? '' : undefined}>
                {t(obj.id === 'tea' && teaMissed ? 'scene.tea.missed' : obj.labelKey)}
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

      {/* The same news as the tea's label, for screen readers. */}
      <p className="sr-only" role="status">
        {teaMissed ? `${t('scene.tea')}: ${t('scene.tea.missed')}` : ''}
      </p>
    </section>
  );
}
