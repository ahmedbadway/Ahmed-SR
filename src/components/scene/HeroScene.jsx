import { useEffect, useRef } from 'react';
import { useLang } from '../../i18n/LanguageProvider.jsx';
import {
  CROP,
  LAPTOP_SCREEN,
  OBJECTS,
  SCENE_HEIGHT,
  SCENE_RATIO,
  SCENE_SIZES,
  SCENE_WIDTH,
  SKY_JOIN,
  STAR_FADE,
  maskLayer,
  sceneLayer,
} from '../../data/SceneGeometry.js';
import { hasNavigated, setOpener } from '../../hooks/useHashRoute.js';
import { prefersReducedMotion, useReducedMotion } from '../../hooks/useReducedMotion.js';
import { dismissHint } from '../../utils/Hint.js';
import { WORDMARK } from '../Logo.jsx';
import StarSky from './StarSky.jsx';

const SCENE = sceneLayer('hero-scene');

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

// Label offset from the centre of its hit box, in stage units, so it lands in
// the same place whatever the box's minimum size does.
function labelStyle(obj) {
  const cx = obj.box.x + obj.box.w / 2;
  const cy = obj.box.y + obj.box.h / 2;
  return {
    '--label-dx': (obj.label.x - cx) / 100,
    '--label-dy': (obj.label.y - cy) / 100,
  };
}

export default function HeroScene({ route }) {
  const { t } = useLang();
  const stageRef = useRef(null);
  const titleRef = useRef(null);
  const scrimRef = useRef(null);
  const zoom = useRef(null);
  const sectionRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const panelOpen = route !== '/';

  // Any panel opening counts as the first interaction with the scene.
  useEffect(() => {
    if (panelOpen) dismissHint();
  }, [panelOpen]);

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
    dismissHint();
  };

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
      {/* ONE container, ONE transform: the scene, the stars and the three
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

        {OBJECTS.map((obj) => (
          <a
            key={obj.id}
            href={`#${obj.route}`}
            className="scene-hit"
            data-obj={obj.id}
            onClick={onObject}
            style={{
              left: `${obj.box.x + obj.box.w / 2}%`,
              top: `${obj.box.y + obj.box.h / 2}%`,
              width: `max(44px, ${obj.box.w}%)`,
              height: `max(44px, ${obj.box.h}%)`,
              ...labelStyle(obj),
            }}
          >
            <span className="scene-label" data-side={obj.label.side}>
              {t(obj.labelKey)}
            </span>
          </a>
        ))}

        {/* Glow-only layers: each cutout's outline, lit with a drop-shadow,
            with the cutout itself masked away so only the halo shows. The
            hit links come first in the DOM so `~` can light them up. */}
        {OBJECTS.map((obj) => {
          const mask = maskLayer(`hero-${obj.id}`);
          return (
            <span key={obj.id} className="scene-glow" data-obj={obj.id} aria-hidden="true">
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
      </div>

      <div ref={scrimRef} className="scene-scrim" aria-hidden="true" />

      <div ref={titleRef} className="scene-title">
        <h1 id="scene-title" className="scene-name font-display">
          <span lang="en" dir="ltr">
            {WORDMARK}
          </span>
        </h1>
        <p className="scene-role">{t('scene.role')}</p>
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
