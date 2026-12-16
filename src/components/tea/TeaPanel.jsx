import { useCallback, useEffect, useRef, useState } from 'react';
import { WhatsappLogo } from '@phosphor-icons/react';
import { useLang } from '../../i18n/LanguageProvider.jsx';
import { closePanel, hasNavigated, takeOpener } from '../../hooks/useHashRoute.js';
import { prefersReducedMotion, useReducedMotion } from '../../hooks/useReducedMotion.js';
import { whatsappUrl } from '../../data/Config.js';
import { OPTIONS, QUESTIONS, typeFromLink } from '../../data/TeaOptions.js';
import { HERO_GLASS_SRC, INTO, glassBox, glassPoint, teaLayout } from '../../data/TeaGeometry.js';
import { clearLift, closeLift, openLift, skipLift } from '../../utils/TeaLift.js';
import { stopTeaSounds, wakeTeaSounds, warmTeaSounds } from '../../utils/TeaSounds.js';
import { CloseButton } from '../panels/GlassPanel.jsx';
import TeaGlass from './TeaGlass.jsx';
import TeaPicks from './TeaPicks.jsx';
import TeaRing from './TeaRing.jsx';

const NO_PICKS = { type: null, size: null, style: null };
// Where each question's first bubble starts on the orbit, so one ring never
// puts its bubbles where the last one had them.
const OFFSET = { type: 0, size: 18, style: 36 };
// Picking the answer that was already there changes nothing: the question
// goes away once its bubble is back in the circle (TeaRing.jsx).
const SAME_MS = 600;
// A first visit can tap the tea before its pictures have arrived (loadTea.js
// fetches them early): the page then opens once they are in, or after this
// long at most, so the glass never makes its trip unseen.
const PICTURES_MS = 800;

// The glass's picture for a set of answers (LEVELS in TeaGeometry.js). The
// questions come in order, so a style means the tea is finished.
function levelOf(picks) {
  if (picks.style) return 'full';
  if (picks.size) return 'sugar';
  if (picks.type) return 'tea';
  return 'empty';
}

const nextQuestion = (picks) => QUESTIONS.find((question) => !picks[question]) ?? null;

// Resolves once the pictures the lift shows first have arrived (the glass
// painted on the table and the page's glass as it stands), or null straight
// away when they already have.
function picturesIn(dialog, level) {
  const pictures = [
    dialog.querySelector('.tea-hero-glass'),
    dialog.querySelector(`.tea-picture[data-level="${level}"]`),
  ].filter(Boolean);
  if (pictures.every((picture) => picture.complete)) return null;
  return Promise.race([
    Promise.allSettled(pictures.map((picture) => picture.decode())),
    new Promise((resolve) => {
      window.setTimeout(resolve, PICTURES_MS);
    }),
  ]);
}

const teaObject = () => takeOpener() ?? document.querySelector('.scene-hit[data-obj="tea"]');

// Tea -> Build (#/build): the visitor makes their website's brief as a glass
// of tea (Ahmed, 2026-12-16). The glass lifts off the rooftop's table to the
// middle of the screen (utils/TeaLift.js), and three questions come one at a
// time as bubbles circling it: what the website is for (the dry tea falls
// in), how big it is (that many sugar cubes drop in) and its colours (mint,
// hot water, a stir: the tea is made). Each answer becomes a small circle
// beside the glass that asks its question again, and the finished tea goes
// to Ahmed on WhatsApp.
//
// A native modal <dialog> (focus trap, the inert page and Escape come from
// the browser) over the rooftop, which stays on screen, softened, as the
// page's background. Like About it closes on its own schedule: the route
// closes it, the glass flies back to the table, and only then does the
// dialog close. The answers stay while the visitor is on the site, so the
// glass is as they left it when they come back.
export default function TeaPanel({ open }) {
  const { t, dir } = useLang();
  const reduce = useReducedMotion();
  const dialogRef = useRef(null);
  const glassRef = useRef(null);
  const titleRef = useRef(null);
  const sendRef = useRef(null);
  const liftRef = useRef(null);
  const openRef = useRef(open);
  const closing = useRef(null);
  // The answer the glass is busy with: a newer answer, or the page closing,
  // makes an older one's result stale.
  const brewing = useRef(0);
  const rings = useRef(0);
  const focused = useRef(null);
  const picksRef = useRef(NO_PICKS);
  const rtlRef = useRef(dir === 'rtl');
  rtlRef.current = dir === 'rtl';

  const [picks, setPicks] = useState(NO_PICKS);
  // The question on the ring: { question, edit, key }, or null.
  const [ring, setRing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [landed, setLanded] = useState(false);
  const [layout, setLayout] = useState(null);

  // Lays the page out for the dialog's size. The glass is placed straight
  // away (custom properties on the dialog), because the lift measures it the
  // moment the page opens; everything else follows through state.
  const measure = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog?.open) return;
    const next = teaLayout(dialog.clientWidth, dialog.clientHeight, rtlRef.current);
    const box = glassBox(next);
    dialog.style.setProperty('--glass-x', `${box.x.toFixed(1)}px`);
    dialog.style.setProperty('--glass-y', `${box.y.toFixed(1)}px`);
    dialog.style.setProperty('--glass-w', `${box.w.toFixed(1)}px`);
    dialog.style.setProperty('--glass-h', `${box.h.toFixed(1)}px`);
    setLayout(next);
  }, []);

  // The next question on the ring, or none once the tea is made.
  const askNext = useCallback((current) => {
    const question = nextQuestion(current);
    rings.current += 1;
    setRing(question ? { question, edit: false, key: rings.current } : null);
  }, []);

  // An answer goes into the glass, which plays its part; the next question
  // comes once the glass is ready for it.
  const choose = useCallback(
    (question, id) => {
      const before = picksRef.current;
      const after = { ...before, [question]: id };
      picksRef.current = after;
      setPicks(after);
      setBusy(true);
      const token = ++brewing.current;
      const cubes = OPTIONS.size.find((option) => option.id === after.size)?.cubes;
      glassRef.current.play(question, { from: levelOf(before), to: levelOf(after), cubes }).then((ready) => {
        if (!ready || brewing.current !== token) return;
        setBusy(false);
        askNext(after);
      });
    },
    [askNext]
  );

  useEffect(() => {
    openRef.current = open;
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (open) {
      // Reopened while the glass was still flying back: start over.
      const reopening = closing.current !== null;
      closing.current = null;
      if (dialog.open && !reopening) return undefined;
      const show = () => {
        clearLift(liftRef.current);
        if (!dialog.open) dialog.showModal();
        measure();
        warmTeaSounds();
        titleRef.current?.focus({ preventScroll: true });
        const lift = openLift(dialog, { moving: hasNavigated() && !prefersReducedMotion() && !reopening });
        liftRef.current = lift;
        lift.landed.then((ok) => {
          if (!ok || liftRef.current !== lift) return;
          setLanded(true);
          // A link can bring the website type with it: it goes in first.
          const preset = typeFromLink();
          if (preset && !picksRef.current.type) choose('type', preset);
          else askNext(picksRef.current);
        });
      };
      const waiting = reopening ? null : picturesIn(dialog, levelOf(picksRef.current));
      if (!waiting) {
        show();
        return undefined;
      }
      // Closed again before the pictures came: nothing to show.
      let wanted = true;
      waiting.then(() => {
        if (wanted) show();
      });
      return () => {
        wanted = false;
      };
    }

    if (!dialog.open) return undefined;
    // Out: whatever the glass was doing ends where it would have ended, and
    // it flies back to the table.
    brewing.current += 1;
    glassRef.current?.stop();
    stopTeaSounds();
    focused.current = null;
    setRing(null);
    setBusy(false);
    setLanded(false);
    const lift = liftRef.current;
    const token = {};
    closing.current = token;
    closeLift(lift).then(() => {
      if (closing.current !== token) return;
      closing.current = null;
      dialog.close();
      clearLift(lift);
      liftRef.current = null;
    });
    return undefined;
  }, [open, measure, askNext, choose]);

  // Escape flies the glass back like the X: it goes through the route.
  // Focus returns to the tea on the table once the dialog has closed.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const onCancel = (event) => {
      event.preventDefault();
      if (openRef.current) closePanel();
    };
    const onClose = () => {
      teaObject()?.focus({ preventScroll: true });
      if (openRef.current) closePanel();
    };
    dialog.addEventListener('cancel', onCancel);
    dialog.addEventListener('close', onClose);
    return () => {
      dialog.removeEventListener('cancel', onCancel);
      dialog.removeEventListener('close', onClose);
    };
  }, []);

  // A new size (a turned phone, a resized window) lays the page out again.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(dialog);
    return () => observer.disconnect();
  }, [measure]);
  // Arabic lays the circles out from the other side.
  useEffect(() => measure(), [dir, measure]);

  // Focus goes with the page: to the first answer of each new question, and
  // to the WhatsApp button once the tea is made. Only when it has nowhere
  // better to be (the page has just opened, or the bubble that was picked
  // has gone), never away from somewhere the visitor moved it.
  useEffect(() => {
    if (!landed || busy) return;
    const target = ring ? `ring-${ring.key}` : 'ready';
    if (focused.current === target) return;
    focused.current = target;
    const dialog = dialogRef.current;
    const active = document.activeElement;
    if (dialog.contains(active) && active !== dialog && active !== titleRef.current) return;
    const element = ring ? dialog.querySelector('.tea-bubble') : (sendRef.current ?? titleRef.current);
    element?.focus({ preventScroll: true });
  }, [ring, landed, busy]);

  const onPick = (id) => {
    wakeTeaSounds();
    const { question, edit } = ring;
    if (edit && picksRef.current[question] === id) {
      const token = ++brewing.current;
      setBusy(true);
      window.setTimeout(() => {
        if (brewing.current !== token) return;
        setBusy(false);
        askNext(picksRef.current);
      }, SAME_MS);
      return;
    }
    choose(question, id);
  };

  // A picked circle asks its question again; the circle being changed puts
  // the question away.
  const onEdit = (question) => {
    wakeTeaSounds();
    if (ring?.edit && ring.question === question) {
      askNext(picksRef.current);
      return;
    }
    rings.current += 1;
    setRing({ question, edit: true, key: rings.current });
  };

  // A tap or a key during the lift skips to the end. Escape and the X keep
  // their own job.
  const skip = (event) => {
    if (event.key === 'Escape') return;
    const onClose = event.target.closest?.('.tea-close');
    if (onClose && (event.type === 'pointerdown' || event.key === 'Enter' || event.key === ' ')) return;
    skipLift(liftRef.current);
  };

  const labels = Object.fromEntries(
    QUESTIONS.filter((question) => picks[question]).map((question) => [question, t(`tea.${question}.${picks[question]}`)])
  );
  const complete = Boolean(picks.style);
  const ready = complete && !ring;

  // The question on the ring, or the one coming once the glass lands.
  const asked = ring?.question ?? (complete ? null : nextQuestion(picks));
  const title = asked ? t(`tea.q.${asked}`) : t('tea.ready');
  let sub = t('tea.readySub');
  if (asked) sub = t(ring?.edit ? `tea.change.${asked}` : `tea.step.${asked}`);

  // The finished tea, as the WhatsApp message, in the visitor's language.
  const brief = complete
    ? [t('tea.brief.hello'), '', ...QUESTIONS.map((question) => `• ${t(`tea.brief.${question}`)}: ${labels[question]}`)].join(
        '\n'
      )
    : '';
  const sendUrl = complete ? whatsappUrl(brief) : '';
  const at = (point) => ({ left: `${point.x.toFixed(1)}px`, top: `${point.y.toFixed(1)}px` });
  const away = ready ? undefined : '';

  let into = null;
  if (ring && layout) {
    into = ring.edit
      ? layout.picks[QUESTIONS.indexOf(ring.question)]
      : glassPoint(layout, ring.question === 'style' ? INTO.inside : INTO.rim);
  }

  return (
    <dialog
      ref={dialogRef}
      className="tea"
      aria-label={t('nav.build')}
      data-landed={landed ? '' : undefined}
      onPointerDown={skip}
      onKeyDown={skip}
    >
      <span className="tea-shade" aria-hidden="true" />
      {/* The glass painted on the rooftop, which makes the trip with the
          page's own glass (TeaLift.js). */}
      <img className="tea-hero-glass" src={HERO_GLASS_SRC} alt="" aria-hidden="true" draggable="false" />
      <div className="tea-lift">
        <TeaGlass ref={glassRef} level={levelOf(picks)} reduce={reduce} />
      </div>

      <div className="tea-head">
        <h2 ref={titleRef} id="tea-title" className="tea-title font-display" tabIndex={-1}>
          <span key={title} className="tea-head-line">
            {title}
          </span>
        </h2>
        <p className="tea-sub font-mono">
          <span key={sub} className="tea-head-line">
            {sub}
          </span>
        </p>
      </div>

      {ring && layout ? (
        <TeaRing
          key={ring.key}
          question={ring.question}
          options={OPTIONS[ring.question].map((option) => ({
            id: option.id,
            label: t(`tea.${ring.question}.${option.id}`),
          }))}
          layout={layout}
          offset={OFFSET[ring.question]}
          picked={picks[ring.question]}
          reduce={reduce}
          labelledBy="tea-title"
          into={into}
          onPick={onPick}
        />
      ) : null}

      {layout ? (
        <TeaPicks
          picks={picks}
          labels={labels}
          layout={layout}
          editing={ring?.edit ? ring.question : null}
          busy={busy}
          onEdit={onEdit}
          t={t}
        />
      ) : null}

      {layout && complete ? (
        <>
          <p
            className="tea-hint font-mono"
            data-away={away}
            style={{ ...at(layout.hint), maxWidth: `${layout.hint.max.toFixed(1)}px` }}
          >
            {t('tea.hint')}
          </p>
          {sendUrl ? (
            <a
              ref={sendRef}
              href={sendUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary tea-send"
              data-away={away}
              style={at(layout.send)}
            >
              <WhatsappLogo size={20} weight="fill" aria-hidden="true" />
              {t('tea.send')}
            </a>
          ) : (
            <span aria-disabled="true" className="btn btn-ghost tea-send" data-away={away} style={at(layout.send)}>
              <WhatsappLogo size={20} aria-hidden="true" />
              {t('contact.whatsappOff')}
            </span>
          )}
        </>
      ) : null}

      <CloseButton onClick={closePanel} className="tea-close" />
    </dialog>
  );
}
