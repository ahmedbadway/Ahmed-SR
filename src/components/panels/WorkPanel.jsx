import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from '@phosphor-icons/react';
import { useLang } from '../../i18n/LanguageProvider.jsx';
import { counted } from '../../i18n/Counted.js';
import { closePanel, hasNavigated, takeOpener } from '../../hooks/useHashRoute.js';
import { prefersReducedMotion, useReducedMotion } from '../../hooks/useReducedMotion.js';
import { CATEGORIES, coverSrc, coverSrcSet, posterSrc, projects, videoSrc } from '../../data/projects.js';
import { hideBrokenImage } from '../../utils/HideBrokenImage.js';
import { WorkRail, onWarmWork } from '../../utils/WorkRail.js';
import GlassPanel from './GlassPanel.jsx';

const FILTERS = ['all', ...CATEGORIES];
// A card is about three quarters of a phone's width and three eighths of a
// laptop's (WorkRail.js); the background reuses the same file.
const COVER_SIZES = '(min-width: 1100px) 38vw, (min-width: 640px) 55vw, 74vw';
const laptopObject = () => takeOpener() ?? document.querySelector('.scene-hit[data-obj="laptop"]');

// The projects in view, as indexes into `projects`, in Ahmed's order.
function listFor(filter) {
  return projects.flatMap((p, i) => (filter === 'all' || p.category === filter ? [i] : []));
}

function countFor(filter) {
  return listFor(filter).length;
}

// Laptop -> Work (Ahmed, 2026-12-18). The camera flies into the laptop, the
// first site plays on its screen, and the screen opens out into this page
// (utils/WorkRail.js runs the dive, the floating and the drag). The sites
// float in the air as wide cards; the one in the middle shows behind the
// whole page, its own video where it has one, and its details sit under it
// with a gold button to the live site. A tap on the middle card opens the
// site too; a tap on a card at the side brings it to the middle. Arrows,
// a drag, a swipe or the keyboard move along; the filter narrows the row.
// The back pill, Escape and browser Back fly the camera out to the rooftop.
export default function WorkPanel({ open }) {
  const { t, lang } = useLang();
  const reduced = useReducedMotion();
  const [filter, setFilter] = useState('all');
  const [active, setActive] = useState(0);
  // The backgrounds and the covers stay out of the page until Work is on its
  // way (a pointer on the laptop, or the page opening), so the rooftop loads
  // nothing extra.
  const [armed, setArmed] = useState(false);
  // Backgrounds that have been near the middle keep their picture.
  const [seen, setSeen] = useState(() => new Set());
  const list = useMemo(() => listFor(filter), [filter]);
  const index = list[Math.min(active, list.length - 1)];
  const project = projects[index];

  const pageRef = useRef(null);
  const stageRef = useRef(null);
  const railRef = useRef(null);
  const refs = useRef({ slots: [], swings: [], bgs: [], shade: null });
  const engine = useRef(null);
  const focusCard = useRef(false);

  useEffect(() => {
    const rail = new WorkRail({
      page: pageRef.current,
      stage: stageRef.current,
      rail: railRef.current,
      refs: refs.current,
      count: projects.length,
      onSelect: setActive,
    });
    engine.current = rail;
    return () => {
      rail.destroy();
      engine.current = null;
    };
  }, []);

  useEffect(() => onWarmWork(() => setArmed(true)), []);

  useEffect(() => {
    engine.current?.update({ list, active, rtl: lang === 'ar', reduced });
  }, [list, active, lang, reduced]);

  useEffect(() => {
    const rail = engine.current;
    if (!rail) return;
    if (open) {
      setArmed(true);
      // The dive follows the camera, which only moves for a visitor already
      // on the rooftop (not a deep link) who has not asked for less motion.
      rail.open({ dive: hasNavigated() && !prefersReducedMotion() });
    } else {
      rail.close();
    }
  }, [open]);

  // The middle site and its neighbours get their background ready. Once
  // the laptop is warm, the first site's video starts loading too.
  useEffect(() => {
    if (!armed) return;
    const near = [list[active - 1], list[active], list[active + 1]].filter((i) => i !== undefined);
    setSeen((prev) => (near.every((i) => prev.has(i)) ? prev : new Set([...prev, ...near])));
  }, [armed, list, active]);

  useEffect(() => {
    if (!armed) return;
    const first = refs.current.bgs[list[active]]?.firstElementChild;
    if (first?.tagName === 'VIDEO') first.preload = 'auto';
    // Only when the backgrounds first appear.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [armed]);

  // Keyboard: focus stays on the card in the middle as it changes.
  useEffect(() => {
    if (!focusCard.current) return;
    focusCard.current = false;
    refs.current.slots[index]?.querySelector('.work-card')?.focus({ preventScroll: true });
  }, [index]);

  const choose = (next) => {
    if (next === filter) return;
    setFilter(next);
    setActive(0);
  };

  const go = (by) => setActive((current) => Math.min(list.length - 1, Math.max(0, current + by)));

  // The arrows follow the reading direction: "next" is leftward in Arabic.
  const onKeyDown = (event) => {
    const forward = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight';
    const back = lang === 'ar' ? 'ArrowRight' : 'ArrowLeft';
    let next = null;
    if (event.key === forward) next = active + 1;
    else if (event.key === back) next = active - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = list.length - 1;
    if (next === null || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest('.work-chips')) return;
    event.preventDefault();
    focusCard.current = Boolean(event.target.closest('.work-card'));
    setActive(Math.min(list.length - 1, Math.max(0, next)));
  };

  const type = (p) => (lang === 'ar' ? p.type_ar : p.type);
  const position = t('work.position').replace('{n}', active + 1).replace('{total}', list.length);
  const sites = counted(t, lang, 'about.sites', projects.length);

  const backdrop = (
    <div className="work-bg" aria-hidden="true">
      {armed
        ? projects.map((p, i) => {
            const keep = (el) => {
              refs.current.bgs[i] = el;
            };
            if (p.video) {
              return (
                <div key={p.id} ref={keep} className="work-bg-layer" data-kind="video">
                  <video
                    className="work-bg-media"
                    src={videoSrc(p.video)}
                    poster={posterSrc(p.video)}
                    muted
                    loop
                    playsInline
                    preload="none"
                  />
                </div>
              );
            }
            if (!seen.has(i)) return null;
            return (
              <div key={p.id} ref={keep} className="work-bg-layer" data-kind="image">
                <img
                  className="work-bg-media"
                  src={coverSrc(p.image)}
                  srcSet={coverSrcSet(p.image)}
                  sizes={COVER_SIZES}
                  alt=""
                  decoding="async"
                  draggable="false"
                  onError={hideBrokenImage}
                />
              </div>
            );
          })
        : null}
      <div
        ref={(el) => {
          refs.current.shade = el;
        }}
        className="work-bg-shade"
      />
    </div>
  );

  return (
    <GlassPanel
      open={open}
      onClose={closePanel}
      returnFocus={laptopObject}
      labelledBy="work-title"
      variant="full"
      zoom
      cardClassName="work"
      backdrop={backdrop}
    >
      <div ref={pageRef} className="work-page" onKeyDown={onKeyDown}>
        <header className="work-head">
          <button type="button" onClick={closePanel} className="glass-pill work-back">
            <ArrowLeft size={16} weight="bold" aria-hidden="true" className="rtl:-scale-x-100" />
            {t('work.back')}
          </button>
          <p className="work-eyebrow font-mono">{t('work.eyebrow').replace('{sites}', sites)}</p>
          <h2 id="work-title" className="work-title font-display">
            {t('work.title')}
          </h2>
          <p className="work-lead">{t('work.lead')}</p>
          <div role="group" aria-label={t('work.filter')} className="work-chips">
            {FILTERS.map((f) => (
              <button key={f} type="button" aria-pressed={filter === f} onClick={() => choose(f)} className="filter-chip">
                {t(`work.filter.${f}`)}
                <span className="filter-count font-mono tabular-nums">{countFor(f)}</span>
              </button>
            ))}
          </div>
        </header>

        <section ref={stageRef} className="work-stage" aria-label={t('work.row')}>
          <ul ref={railRef} className="work-rail">
            {projects.map((p, i) => {
              const at = list.indexOf(i);
              const middle = i === index;
              // Two cards either side of the middle load ahead of time, so
              // the next one is ready before it slides in; the rest wait.
              const ahead = armed && at >= 0 && Math.abs(at - active) <= 2;
              return (
                <li
                  key={p.id}
                  ref={(el) => {
                    refs.current.slots[i] = el;
                  }}
                  className="work-slot"
                  aria-hidden={at >= 0 ? undefined : 'true'}
                  data-active={middle ? '' : undefined}
                >
                  <div
                    ref={(el) => {
                      refs.current.swings[i] = el;
                    }}
                    className="work-swing"
                  >
                    <a
                      className="work-card"
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      draggable="false"
                      data-index={i}
                      tabIndex={middle ? 0 : -1}
                      aria-label={`${p.name}, ${type(p)}. ${t('work.visit')}`}
                    >
                      <span className="work-card-name" aria-hidden="true">
                        {p.name}
                      </span>
                      <img
                        src={coverSrc(p.image)}
                        srcSet={coverSrcSet(p.image)}
                        sizes={COVER_SIZES}
                        width="1600"
                        height="1000"
                        alt={t('work.coverAlt').replace('{name}', p.name)}
                        loading={ahead ? 'eager' : 'lazy'}
                        decoding="async"
                        draggable="false"
                        onError={hideBrokenImage}
                      />
                    </a>
                  </div>
                  <span className="work-tag font-mono" aria-hidden="true">
                    {t(`work.filter.${p.category}`)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="work-caption">
          <div className="work-dots" aria-hidden="true">
            {list.map((i, j) => (
              <span key={projects[i].id} data-on={j === active ? '' : undefined} />
            ))}
          </div>
          {/* Keyed by the project, so each new one fades in as a whole. */}
          <div key={project.id} className="work-detail">
            <h3 className="work-name font-display">{project.name}</h3>
            <p className="work-meta">
              {type(project)}
              <span aria-hidden="true" className="work-sep">
                ·
              </span>
              {t(`work.filter.${project.category}`)}
            </p>
            <p className="work-desc">{lang === 'ar' ? project.description_ar : project.description}</p>
            <ul className="work-tech">
              {project.tech.map((name) => (
                <li key={name} dir="ltr">
                  {name}
                </li>
              ))}
            </ul>
          </div>
          {/* The arrows are aria-disabled at either end, not disabled: a
              disabled button drops the keyboard's focus, and the arrow keys
              stop with it. */}
          <div className="work-controls">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-disabled={active === 0 ? 'true' : undefined}
              aria-label={t('work.prev')}
              className="glass-button work-step"
            >
              <ArrowLeft size={18} weight="bold" aria-hidden="true" className="rtl:-scale-x-100" />
            </button>
            <p className="work-count font-mono tabular-nums">{position}</p>
            <a href={project.url} target="_blank" rel="noopener noreferrer" className="work-visit">
              {t('work.cta')}
              <ArrowUpRight size={16} weight="bold" aria-hidden="true" className="rtl:-scale-x-100" />
              <span className="sr-only">{`: ${project.name} (${t('work.newTab')})`}</span>
            </a>
            {/* Balances the counter, so the gold button sits in the middle. */}
            <span className="work-count" aria-hidden="true" />
            <button
              type="button"
              onClick={() => go(1)}
              aria-disabled={active >= list.length - 1 ? 'true' : undefined}
              aria-label={t('work.next')}
              className="glass-button work-step"
            >
              <ArrowRight size={18} weight="bold" aria-hidden="true" className="rtl:-scale-x-100" />
            </button>
          </div>
          <p className="sr-only" aria-live="polite">
            {`${project.name}, ${position}`}
          </p>
        </div>
      </div>
    </GlassPanel>
  );
}
