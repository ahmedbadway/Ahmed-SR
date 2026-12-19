import { useEffect, useRef } from 'react';
import { ArrowLeft } from '@phosphor-icons/react';
import { useLang } from '../../i18n/LanguageProvider.jsx';
import { counted } from '../../i18n/Counted.js';
import { closePanel, hasNavigated, takeOpener } from '../../hooks/useHashRoute.js';
import { prefersReducedMotion } from '../../hooks/useReducedMotion.js';
import { CATEGORIES, projects } from '../../data/projects.js';
import { BACK, BACK_RATIO, CROP_LEFT, PAN, WALL } from '../../data/AboutGeometry.js';
import { clearFlip, closeFlip, openFlip, skipFlip } from '../../utils/AboutFlip.js';
import { WORDMARK } from '../Logo.jsx';
import { CloseButton } from './GlassPanel.jsx';

const meObject = () => takeOpener() ?? document.querySelector('.scene-hit[data-obj="me"]');

// The first name flies out of the scene as it turns over. A proper noun, so
// it stays as it is in both languages, like the wordmark.
const FIRST_NAME = WORDMARK.split(' ')[0];

// Me -> About: the back of the rooftop. The scene turns over (AboutFlip.js)
// and shows Ahmed from behind, looking at the pyramids, with the title in the
// sky in the same voice and type as the scene's own, and the live sites
// counted on the wall by the lantern. Nothing else: Work is on the laptop and
// Build on the tea, on the front.
//
// A native modal <dialog> (focus trap, the inert page and Escape come from the
// browser), like the other panels, but it closes on its own schedule: the
// route closes it, the turn plays back, and only then does the dialog close.
// It is always in the HTML, so every word is prerendered and indexable.
export default function AboutPanel({ open }) {
  const { t, lang } = useLang();
  const dialogRef = useRef(null);
  const flipRef = useRef(null);
  const openRef = useRef(open);
  const closing = useRef(null);

  useEffect(() => {
    openRef.current = open;
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      // Reopened while the turn was still playing back: start over.
      const reopening = closing.current !== null;
      closing.current = null;
      if (dialog.open && !reopening) return;
      clearFlip(flipRef.current);
      if (!dialog.open) {
        dialog.showModal();
        // Focus starts on the X in both languages. The browser would pick the
        // hint above it (the first control) whenever React drew the dialog
        // itself, as it does for an Arabic visit, instead of keeping the
        // prerendered English.
        dialog.querySelector('.about-close')?.focus({ preventScroll: true });
      }
      flipRef.current = openFlip(dialog, { moving: hasNavigated() && !prefersReducedMotion() && !reopening });
      return;
    }

    if (!dialog.open) return;
    const flip = flipRef.current;
    const token = {};
    closing.current = token;
    closeFlip(flip).then(() => {
      if (closing.current !== token) return;
      closing.current = null;
      dialog.close();
      clearFlip(flip);
      flipRef.current = null;
    });
  }, [open]);

  // Escape plays the turn back like the X: it goes through the route.
  // Focus returns to Ahmed once the dialog has closed.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const onCancel = (event) => {
      event.preventDefault();
      if (openRef.current) closePanel();
    };
    const onClose = () => {
      meObject()?.focus({ preventScroll: true });
      if (openRef.current) closePanel();
    };
    dialog.addEventListener('cancel', onCancel);
    dialog.addEventListener('close', onClose);
    return () => {
      dialog.removeEventListener('cancel', onCancel);
      dialog.removeEventListener('close', onClose);
    };
  }, []);

  // The picture behind About is lazy (most visits never turn the scene
  // over), so it is fetched once the page is idle: the turn never lands on an
  // empty back.
  useEffect(() => {
    let timer = 0;
    const warm = () => {
      timer = window.setTimeout(() => {
        const image = new Image();
        image.decoding = 'async';
        image.src = BACK.src;
      }, 2500);
    };
    if (document.readyState === 'complete') warm();
    else window.addEventListener('load', warm, { once: true });
    return () => {
      window.removeEventListener('load', warm);
      window.clearTimeout(timer);
    };
  }, []);

  // A tap or a key during the turn skips to the end. Escape, the X and the
  // hint keep their own job (focus starts on the X, so Enter and Space there close).
  const skip = (event) => {
    if (event.key === 'Escape') return;
    const onClose = event.target.closest?.('.about-close, .about-back');
    if (onClose && (event.type === 'pointerdown' || event.key === 'Enter' || event.key === ' ')) return;
    skipFlip(flipRef.current);
  };

  // The live sites, counted from the data, and the same sites per industry
  // as a list of quantities ("2 clinics, 5 brands, 4 studios").
  const sites = counted(t, lang, 'about.sites', projects.length);
  const industries = new Intl.ListFormat(lang, { type: 'unit', style: 'short' }).format(
    CATEGORIES.map((category) => [category, projects.filter((p) => p.category === category).length])
      .filter(([, count]) => count > 0)
      .map(([category, count]) => counted(t, lang, `about.${category}`, count))
  );

  return (
    <dialog ref={dialogRef} className="about" aria-label={t('nav.about')} onPointerDown={skip} onKeyDown={skip}>
      <div
        className="about-face"
        style={{
          '--back-ratio': BACK_RATIO,
          '--crop-left': CROP_LEFT,
          '--pan-to': PAN.to,
          '--wall-x': `${WALL.x}%`,
          '--wall-y': `${WALL.y}%`,
          '--wall-w': `${WALL.w}%`,
          '--wall-h': `${WALL.h}%`,
          '--wall-skew': `${WALL.skew}deg`,
        }}
      >
        <div className="about-copy">
          <h2 className="scene-name font-display" data-reveal="line">
            {t('about.sig')}
          </h2>
          <p className="scene-line font-display">
            <span data-reveal="line">{t('about.line1')}</span> <span data-reveal="line">{t('about.line2')}</span>
          </p>
          {/* The hint points at the laptop and the tea, so it is also the way
              back to them: it closes About and lands on the rooftop. */}
          <p className="about-hint font-mono" data-reveal="line">
            <button type="button" onClick={closePanel} className="about-back">
              <ArrowLeft size={14} weight="bold" aria-hidden="true" className="rtl:-scale-x-100" />
              {t('about.hint')}
            </button>
          </p>
        </div>

        <div className="about-stage">
          <img
            className="about-img"
            src={BACK.src}
            width={BACK.width}
            height={BACK.height}
            alt={t('about.alt')}
            loading="lazy"
            decoding="async"
          />
          <div className="about-wall">
            <p className="about-wall-big font-display" data-reveal="wall">
              {t('about.live').replace('{sites}', sites)}
            </p>
            <p className="about-wall-small font-mono" data-reveal="wall">
              {industries}
            </p>
          </div>
        </div>

        {/* The dialog opens with focus here, not on the hint above it. */}
        <CloseButton onClick={closePanel} className="about-close" />
      </div>

      <p className="about-word font-display" aria-hidden="true">
        <span>{t('about.word')}</span>
        {FIRST_NAME}
      </p>
    </dialog>
  );
}
