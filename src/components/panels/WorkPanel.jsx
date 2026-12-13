import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from '@phosphor-icons/react';
import { useLang } from '../../i18n/LanguageProvider.jsx';
import { closePanel, takeOpener } from '../../hooks/useHashRoute.js';
import { useGlassTilt } from '../../hooks/useGlassTilt.js';
import { prefersReducedMotion } from '../../hooks/useReducedMotion.js';
import { projects, CATEGORIES, coverSrc, coverSrcSet } from '../../data/projects.js';
import { hideBrokenImage } from '../../utils/HideBrokenImage.js';
import GlassPanel from './GlassPanel.jsx';
import GlassLayers from '../GlassLayers.jsx';
import RooftopBackdrop from '../RooftopBackdrop.jsx';

const FILTERS = ['all', ...CATEGORIES];
const laptopObject = () => takeOpener() ?? document.querySelector('.scene-hit[data-obj="laptop"]');

function countFor(filter) {
  return filter === 'all' ? projects.length : projects.filter((p) => p.category === filter).length;
}

// One project as a pane of glass: the cover, the name, what it is, and an
// arrow. The whole card is the link to the live site.
function WorkCard({ project, index }) {
  const { t, lang } = useLang();
  const { cardRef, glareRef, handlers } = useGlassTilt(5);
  const type = lang === 'ar' ? project.type_ar : project.type;

  return (
    <li className="work-slot" style={{ '--i': index }} {...handlers}>
      <a
        ref={cardRef}
        href={project.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${project.name}, ${type}. ${t('work.visit')}`}
        className="work-item glass-card"
      >
        <GlassLayers glareRef={glareRef} />
        <span className="work-cover">
          <img
            src={coverSrc(project.image)}
            srcSet={coverSrcSet(project.image)}
            sizes="(min-width: 768px) 26rem, 82vw"
            width="1600"
            height="1000"
            alt={t('work.coverAlt').replace('{name}', project.name)}
            loading="lazy"
            decoding="async"
            onError={hideBrokenImage}
          />
        </span>
        <span className="work-body">
          <span className="flex items-start justify-between gap-4">
            <span className="min-w-0">
              <span className="block font-display text-[1.35rem] font-semibold leading-tight tracking-tight text-ink">
                {project.name}
              </span>
              <span className="mt-1.5 block text-sm text-muted">
                {type}
                <span aria-hidden="true" className="px-1.5 text-faint">
                  /
                </span>
                {t(`work.filter.${project.category}`)}
              </span>
            </span>
            <span aria-hidden="true" className="work-arrow">
              <ArrowUpRight size={16} weight="bold" className="rtl:-scale-x-100" />
            </span>
          </span>
          <span className="mt-3 block text-pretty text-[0.925rem] leading-relaxed text-muted">
            {lang === 'ar' ? project.description_ar : project.description}
          </span>
        </span>
      </a>
    </li>
  );
}

// Laptop -> Work: the camera flies into the laptop screen (HeroScene), then
// this full-screen layer fades in over it, with the rooftop behind its glass.
// The projects sit in one row of glass cards that slides sideways: swiped on
// phones, the arrows (or a trackpad) on desktop. The back control (and
// Escape, and browser Back) flies the camera back out.
export default function WorkPanel({ open }) {
  const { t, lang } = useLang();
  const [filter, setFilter] = useState('all');
  const [current, setCurrent] = useState(0);
  const trackRef = useRef(null);
  const visible = filter === 'all' ? projects : projects.filter((p) => p.category === filter);

  // A new filter starts the row from its first card.
  useEffect(() => {
    trackRef.current?.scrollTo({ left: 0 });
    setCurrent(0);
  }, [filter]);

  // The counter follows the card nearest the row's start edge. scrollLeft
  // runs negative under RTL, so the distance is taken as an absolute value.
  const onScroll = () => {
    const track = trackRef.current;
    const first = track?.firstElementChild;
    if (!first) return;
    const step = first.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || '0');
    setCurrent(Math.min(visible.length - 1, Math.round(Math.abs(track.scrollLeft) / step)));
  };

  // One card per press. "Next" always means further along the reading
  // direction, which is leftward under RTL.
  const slide = (by) => {
    const track = trackRef.current;
    const first = track?.firstElementChild;
    if (!first) return;
    const step = first.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || '0');
    track.scrollBy({
      left: by * step * (lang === 'ar' ? -1 : 1),
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  const atStart = current === 0;
  const atEnd = current >= visible.length - 1;

  return (
    <GlassPanel
      open={open}
      onClose={closePanel}
      returnFocus={laptopObject}
      labelledBy="work-title"
      variant="full"
      zoom
      cardClassName="work-card"
      backdrop={<RooftopBackdrop variant="work" />}
    >
      <div className="work-bar">
        <div className="shell flex items-center">
          <button type="button" onClick={closePanel} className="glass-pill">
            <ArrowLeft size={16} weight="bold" aria-hidden="true" className="rtl:-scale-x-100" />
            {t('work.back')}
          </button>
        </div>
      </div>

      <div className="work-head shell">
        <div>
          <h2
            id="work-title"
            className="font-display text-[clamp(2.4rem,5.4vw,4.5rem)] font-semibold leading-[1.02] tracking-display text-ink"
          >
            {t('work.title')}
          </h2>
          <p className="mt-4 max-w-[46ch] text-pretty text-lg leading-relaxed text-muted">{t('work.lead')}</p>
        </div>

        <div role="group" aria-label={t('work.filter')} className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const on = filter === f;
            return (
              <button key={f} type="button" aria-pressed={on} onClick={() => setFilter(f)} className="filter-chip">
                {t(`work.filter.${f}`)}
                <span className="font-mono text-xs tabular-nums">{countFor(f)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <section aria-label={t('work.row')} className="work-rail">
        {/* Keyed by the filter, so a new selection fades in as one set. */}
        <ul key={filter} ref={trackRef} onScroll={onScroll} className="work-track">
          {visible.map((p, index) => (
            <WorkCard key={p.id} project={p} index={index} />
          ))}
        </ul>

        <div className="shell work-controls">
          <p className="font-mono text-sm tabular-nums text-muted">
            {t('work.position').replace('{n}', current + 1).replace('{total}', visible.length)}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => slide(-1)}
              disabled={atStart}
              aria-label={t('work.prev')}
              className="glass-button work-step"
            >
              <ArrowLeft size={18} weight="bold" aria-hidden="true" className="rtl:-scale-x-100" />
            </button>
            <button
              type="button"
              onClick={() => slide(1)}
              disabled={atEnd}
              aria-label={t('work.next')}
              className="glass-button work-step"
            >
              <ArrowRight size={18} weight="bold" aria-hidden="true" className="rtl:-scale-x-100" />
            </button>
          </div>
        </div>
      </section>
    </GlassPanel>
  );
}
