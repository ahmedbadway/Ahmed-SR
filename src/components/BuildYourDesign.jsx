import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, WhatsappLogo, Copy, Check, X, CaretUp } from '@phosphor-icons/react';
import { navigate } from '../hooks/useHashRoute.js';
import { scrollToId } from '../utils/scrollToId.js';
import { useLang } from '../i18n/LanguageProvider.jsx';
import { whatsappUrl } from '../data/Config.js';
import {
  STEPS,
  PROJECT_TYPES,
  VIBES,
  PALETTES,
  SIZES,
  TIMELINES,
  EXTRAS,
  DEFAULT_PALETTE,
  DEFAULT_TIMELINE,
} from '../data/BuildOptions.js';
import BuildPreview from './BuildPreview.jsx';
import RooftopBackdrop from './RooftopBackdrop.jsx';
import { TypeStep, LookStep, SizeStep, ExtrasStep, ReviewStep } from './BuildSteps.jsx';

// Build Your Design: a five-step brief (type, look, size, extras, review) with
// a live preview. One step shows at a time and slides in from the side it came
// from (CSS keyframes, see .builder in index.css). The finished brief goes to
// WhatsApp in the visitor's language. Phones get the preview in a bottom
// sheet, opened from the dock that also holds Back / Next.
const LAST = STEPS.length - 1;
const AUTO_ADVANCE_MS = 350;

// A link can arrive with the project type already picked: the service cards
// in About open #/build?type=clinic, and Ahmed can send the same link to a
// client. Read once when the studio opens; the visitor can still change it.
function typeFromLink() {
  if (typeof window === 'undefined') return null;
  const query = window.location.hash.split('?')[1];
  if (!query) return null;
  const id = new URLSearchParams(query).get('type');
  return PROJECT_TYPES.some((option) => option.id === id) ? id : null;
}

export default function BuildYourDesign() {
  const { t, lang } = useLang();

  const [step, setStep] = useState(0);
  const [visited, setVisited] = useState(0);
  // +1 when moving forward, -1 when moving back: sets the slide direction.
  const [dir, setDir] = useState(1);
  // True while a step is opened from the review summary.
  const [editing, setEditing] = useState(false);

  const [type, setType] = useState(typeFromLink);
  const [vibe, setVibe] = useState(null);
  const [paletteId, setPaletteId] = useState(DEFAULT_PALETTE);
  const [size, setSize] = useState(null);
  const [timeline, setTimeline] = useState(DEFAULT_TIMELINE);
  const [extras, setExtras] = useState([]);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  // 'idle' | 'copied' | 'failed'
  const [copyState, setCopyState] = useState('idle');

  const headingRef = useRef(null);
  const sheetRef = useRef(null);
  const advanceTimer = useRef(0);
  const firstRender = useRef(true);

  const palette = PALETTES.find((p) => p.id === paletteId) ?? PALETTES[0];
  const labelOf = (list, id) => {
    const found = list.find((o) => o.id === id);
    return found ? t(found.key) : null;
  };
  const sizeLabel = size ? `${t(`size.${size}`)} (${t(`size.${size}.range`)})` : null;
  const extrasLabel = extras.map((id) => labelOf(EXTRAS, id)).join(lang === 'ar' ? '، ' : ', ');

  const goTo = (next) => {
    window.clearTimeout(advanceTimer.current);
    setDir(next >= step ? 1 : -1);
    setStep(next);
    setVisited((v) => Math.max(v, next));
  };
  const goNext = () => {
    if (editing) {
      setEditing(false);
      goTo(LAST);
    } else {
      goTo(Math.min(step + 1, LAST));
    }
  };
  const goBack = () => {
    setEditing(false);
    goTo(Math.max(step - 1, 0));
  };
  const editStep = (n) => {
    setEditing(true);
    goTo(n);
  };

  const pickType = (id) => {
    setType(id);
    if (step !== 0 || editing) return;
    window.clearTimeout(advanceTimer.current);
    advanceTimer.current = window.setTimeout(() => goTo(1), AUTO_ADVANCE_MS);
  };
  useEffect(() => () => window.clearTimeout(advanceTimer.current), []);

  const toggleExtra = (id) =>
    setExtras((prev) => (prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]));

  // On every step change: focus the new question for screen readers and
  // keyboards, and bring the top of the flow back into view on phones.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
    const flow = document.getElementById('build-flow');
    if (flow && flow.getBoundingClientRect().top < 0) scrollToId('build-flow');
  }, [step]);

  const brief = useMemo(() => {
    const none = t('build.none');
    const lines = [
      t('brief.header'),
      '',
      `• ${t('brief.project')}: ${labelOf(PROJECT_TYPES, type) ?? t('build.discuss')}`,
      `• ${t('brief.style')}: ${labelOf(VIBES, vibe) ?? none}`,
      `• ${t('brief.palette')}: ${t(palette.key)}`,
      `• ${t('brief.size')}: ${sizeLabel ?? none}`,
      `• ${t('brief.timeline')}: ${labelOf(TIMELINES, timeline)}`,
      `• ${t('brief.extras')}: ${extrasLabel || '-'}`,
      `• ${t('brief.included')}: ${t('build.includedList')}`,
    ];
    if (name.trim()) lines.push(`• ${t('brief.from')}: ${name.trim()}`);
    if (note.trim()) lines.push('', `${t('brief.notes')}: ${note.trim()}`);
    return lines.join('\n');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, vibe, palette, size, timeline, extras, name, note, lang]);

  const canSend = Boolean(whatsappUrl());
  const sendWhatsApp = () => {
    const url = whatsappUrl(brief);
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  };
  const copyBrief = async () => {
    try {
      await navigator.clipboard.writeText(brief);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
    setTimeout(() => setCopyState('idle'), 2400);
  };
  // The Contact card lives on the rooftop scene.
  const goContact = () => navigate('/contact');

  // Mobile preview sheet: a native modal dialog (focus trap and Escape come
  // free; index.css stills the page underneath while it is open).
  const openSheet = () => sheetRef.current?.showModal();
  const closeSheet = () => sheetRef.current?.close();

  const stepName = STEPS[step];
  const stepOf = t('build.stepOf').replace('{n}', step + 1).replace('{total}', STEPS.length);
  const previewText = t('build.previewOf')
    .replace('{type}', labelOf(PROJECT_TYPES, type) ?? t('build.none'))
    .replace('{vibe}', labelOf(VIBES, vibe) ?? t('build.none'))
    .replace('{palette}', t(palette.key));

  const reviewRows = [
    { label: t('build.sumProject'), value: labelOf(PROJECT_TYPES, type) ?? t('build.discuss'), step: 0 },
    { label: t('build.sumVibe'), value: labelOf(VIBES, vibe) ?? t('build.none'), step: 1 },
    { label: t('build.sumPalette'), value: t(palette.key), step: 1 },
    { label: t('build.sumSize'), value: sizeLabel ?? t('build.none'), step: 2 },
    { label: t('build.sumTimeline'), value: labelOf(TIMELINES, timeline), step: 2 },
    { label: t('build.sumExtras'), value: extrasLabel || '-', step: 3 },
  ];

  const SendButton = ({ className = '' }) =>
    canSend ? (
      <button type="button" onClick={sendWhatsApp} className={`btn btn-primary ${className}`}>
        <WhatsappLogo size={19} weight="fill" />
        {t('build.send')}
      </button>
    ) : (
      <span aria-disabled="true" className={`btn btn-ghost cursor-not-allowed opacity-60 ${className}`}>
        <WhatsappLogo size={19} />
        {t('contact.whatsappOff')}
      </span>
    );

  const nextLabel = editing ? t('build.toSummary') : t('build.next');
  const NavButtons = ({ dock = false }) => (
    <div className="flex items-center gap-3">
      {/* In the dock, Back is icon-only so Next / Send keep the width. */}
      <button
        type="button"
        onClick={goBack}
        disabled={step === 0}
        aria-label={dock ? t('build.prev') : undefined}
        className={`btn btn-ghost shrink-0 disabled:cursor-not-allowed disabled:opacity-40 ${dock ? 'h-12 w-12 p-0' : 'px-5'}`}
      >
        <ArrowLeft size={16} weight="bold" className="rtl:-scale-x-100" />
        {dock ? null : t('build.prev')}
      </button>
      {step < LAST ? (
        <button type="button" onClick={goNext} className={`btn btn-primary ${dock ? 'h-12 min-w-0 flex-1 px-4' : ''}`}>
          {nextLabel}
          <ArrowRight size={16} weight="bold" className="rtl:-scale-x-100" />
        </button>
      ) : dock ? (
        <SendButton className="h-12 min-w-0 flex-1 px-4" />
      ) : null}
    </div>
  );

  let body = null;
  if (stepName === 'type') body = <TypeStep t={t} type={type} onPick={pickType} />;
  if (stepName === 'look')
    body = <LookStep t={t} vibe={vibe} setVibe={setVibe} paletteId={paletteId} setPaletteId={setPaletteId} />;
  if (stepName === 'size')
    body = <SizeStep t={t} size={size} setSize={setSize} timeline={timeline} setTimeline={setTimeline} />;
  if (stepName === 'extras') body = <ExtrasStep t={t} extras={extras} toggleExtra={toggleExtra} />;
  if (stepName === 'review')
    body = (
      <ReviewStep
        t={t}
        name={name}
        setName={setName}
        note={note}
        setNote={setNote}
        rows={reviewRows}
        onEdit={editStep}
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          {/* On phones the send button lives in the dock, in thumb reach. */}
          <SendButton className="hidden lg:inline-flex" />
          <button type="button" onClick={copyBrief} aria-live="polite" className="btn btn-ghost">
            {copyState === 'copied' ? (
              <>
                <Check size={17} weight="bold" className="text-gold" />
                {t('build.copied')}
              </>
            ) : copyState === 'failed' ? (
              t('build.copyFailed')
            ) : (
              <>
                <Copy size={17} />
                {t('build.copy')}
              </>
            )}
          </button>
        </div>
      </ReviewStep>
    );

  return (
    <section className="builder pb-48 pt-28 md:pt-36 lg:pb-32">
      <RooftopBackdrop variant="build" />
      <div className="shell">
        <div className="fade-rise">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="group inline-flex items-center gap-2 text-sm text-muted transition-colors can-hover:hover:text-ink"
          >
            <ArrowLeft
              size={16}
              className="transition-transform rtl:-scale-x-100 can-hover:group-hover:-translate-x-0.5 can-hover:rtl:group-hover:translate-x-0.5"
            />
            {t('build.back')}
          </button>
          <span className="eyebrow mt-8 block">{t('build.eyebrow')}</span>
          <h1 className="mt-3 font-display text-[clamp(2.25rem,6vw,4.25rem)] font-semibold leading-[1] tracking-display text-ink">
            {t('build.titleA')} <span className="text-gold">{t('build.titleB')}</span>.
          </h1>
          <p className="mt-4 max-w-[48ch] text-pretty text-base leading-relaxed text-muted md:text-lg">
            {t('build.lead')}
          </p>
        </div>

        <div id="build-flow" className="mt-10 grid gap-12 md:mt-14 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            {/* Progress: "Step 2 of 5" plus one segment per step. Reached
                steps can be revisited. */}
            <nav aria-label={t('build.stepsNav')}>
              <p aria-live="polite" className="font-mono text-sm tabular-nums text-gold">
                {stepOf}
              </p>
              <ol className="mt-3 grid grid-cols-5 gap-1.5">
                {STEPS.map((s, i) => {
                  const reached = i <= visited;
                  return (
                    <li key={s}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(false);
                          goTo(i);
                        }}
                        disabled={!reached}
                        aria-current={i === step ? 'step' : undefined}
                        className="group flex w-full flex-col gap-2 text-start disabled:cursor-default"
                      >
                        <span
                          className={`block h-1 w-full rounded-full transition-colors duration-300 ${
                            i <= step ? 'bg-gold' : reached ? 'bg-gold-line' : 'bg-surface-2'
                          }`}
                        />
                        <span
                          className={`sr-only text-xs transition-colors md:not-sr-only md:block ${
                            i === step ? 'text-ink' : reached ? 'text-muted can-hover:group-hover:text-ink' : 'text-faint'
                          }`}
                        >
                          {t(`build.step.${s}`)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            <div key={step} className="builder-step mt-10" style={{ '--sdir': dir }}>
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="font-display text-[clamp(1.6rem,3.6vw,2.4rem)] font-semibold leading-tight tracking-tight text-ink focus:outline-none"
              >
                {t(`build.q.${stepName}`)}
              </h2>
              <div className="mt-7">{body}</div>
            </div>

            <div className="mt-10 hidden lg:block">
              <NavButtons />
            </div>

            <p className="mt-10 text-sm text-faint">
              {t('build.talk')}{' '}
              <button type="button" onClick={goContact} className="text-gold underline-offset-2 can-hover:hover:underline">
                {t('build.contactOptions')}
              </button>
            </p>
          </div>

          {/* Desktop preview: sticky beside the questions. */}
          <aside className="hidden lg:col-span-5 lg:block">
            <div className="sticky top-28">
              <p className="eyebrow">{t('build.preview')}</p>
              <p className="sr-only">{previewText}</p>
              <div className="glass-card glass-frame mt-4">
                <BuildPreview type={type} vibe={vibe} palette={palette} t={t} />
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Phone dock: the preview strip opens the sheet; Back / Next below. */}
      <div className="builder-dock lg:hidden">
        <button type="button" onClick={openSheet} className="flex w-full items-center gap-3 text-start">
          <span aria-hidden="true" className="flex h-7 w-12 shrink-0 overflow-hidden rounded-md ring-1 ring-line">
            {palette.swatches.map((c, i) => (
              <span key={i} className="flex-1" style={{ background: c }} />
            ))}
          </span>
          <span className="min-w-0 flex-1 truncate text-sm text-muted">
            {[labelOf(PROJECT_TYPES, type), labelOf(VIBES, vibe), t(palette.key)].filter(Boolean).join(' · ')}
          </span>
          <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-gold">
            {t('build.openPreview')}
            <CaretUp size={14} weight="bold" />
          </span>
        </button>
        <div className="mt-3">
          <NavButtons dock />
        </div>
      </div>

      <dialog
        ref={sheetRef}
        aria-label={t('build.preview')}
        className="builder-sheet lg:hidden"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeSheet();
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <p className="eyebrow">{t('build.preview')}</p>
          <button
            type="button"
            onClick={closeSheet}
            aria-label={t('build.closePreview')}
            className="glass-button grid h-11 w-11 place-items-center rounded-full"
          >
            <X size={18} />
          </button>
        </div>
        <p className="mt-2 text-sm text-muted">{previewText.split(': ').slice(1).join(': ')}</p>
        <div className="mt-4">
          <BuildPreview type={type} vibe={vibe} palette={palette} t={t} />
        </div>
      </dialog>
    </section>
  );
}
