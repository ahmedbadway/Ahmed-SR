import { useState } from 'react';
import { ArrowLeft, ArrowUpRight } from '@phosphor-icons/react';
import { useLang } from '../../i18n/LanguageProvider.jsx';
import { closePanel, takeOpener } from '../../hooks/useHashRoute.js';
import { projects, CATEGORIES, coverSrc, coverSrcSet } from '../../data/projects.js';
import { hideBrokenImage } from '../../utils/HideBrokenImage.js';
import GlassPanel from './GlassPanel.jsx';

const FILTERS = ['all', ...CATEGORIES];
const laptopObject = () => takeOpener() ?? document.querySelector('.scene-hit[data-obj="laptop"]');

function countFor(filter) {
  return filter === 'all' ? projects.length : projects.filter((p) => p.category === filter).length;
}

// Laptop -> Work: the camera flies into the laptop screen (HeroScene), then
// this full-screen glass layer fades in over it. The back control (and
// Escape, and browser Back) flies the camera back out.
export default function WorkPanel({ open }) {
  const { t, lang } = useLang();
  const isAr = lang === 'ar';
  const [filter, setFilter] = useState('all');
  const visible = filter === 'all' ? projects : projects.filter((p) => p.category === filter);

  return (
    <GlassPanel
      open={open}
      onClose={closePanel}
      returnFocus={laptopObject}
      labelledBy="work-title"
      variant="full"
      zoom
      cardClassName="work-card"
    >
      <div className="work-bar">
        <div className="shell flex items-center">
          <button type="button" onClick={closePanel} className="glass-pill">
            <ArrowLeft size={16} weight="bold" aria-hidden="true" className="rtl:-scale-x-100" />
            {t('work.back')}
          </button>
        </div>
      </div>

      <div className="shell pb-24 pt-6 md:pb-32 md:pt-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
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
                <button
                  key={f}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFilter(f)}
                  className="filter-chip"
                >
                  {t(`work.filter.${f}`)}
                  <span className="font-mono text-xs tabular-nums">{countFor(f)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Keyed by the filter, so a new selection fades in as one set. */}
        <ul key={filter} className="work-grid mt-12 md:mt-16">
          {visible.map((p) => {
            const type = isAr ? p.type_ar : p.type;
            return (
              <li key={p.id}>
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${p.name}, ${type}. ${t('work.visit')}`}
                  className="work-item group"
                >
                  <span className="work-cover">
                    <img
                      src={coverSrc(p.image)}
                      srcSet={coverSrcSet(p.image)}
                      sizes="(min-width: 768px) 46vw, 92vw"
                      width="1600"
                      height="1000"
                      alt={t('work.coverAlt').replace('{name}', p.name)}
                      loading="lazy"
                      decoding="async"
                      onError={hideBrokenImage}
                    />
                  </span>
                  <span className="mt-5 flex items-start justify-between gap-4">
                    <span className="min-w-0">
                      <span className="block font-display text-[clamp(1.3rem,2.2vw,1.75rem)] font-semibold leading-tight tracking-tight text-ink">
                        {p.name}
                      </span>
                      <span className="mt-1.5 block text-sm text-muted">
                        {type}
                        <span aria-hidden="true" className="px-1.5 text-faint">
                          /
                        </span>
                        {t(`work.filter.${p.category}`)}
                      </span>
                      <span className="mt-3 block max-w-[52ch] text-pretty text-[0.95rem] leading-relaxed text-muted">
                        {isAr ? p.description_ar : p.description}
                      </span>
                    </span>
                    <span aria-hidden="true" className="work-arrow">
                      <ArrowUpRight size={16} weight="bold" className="rtl:-scale-x-100" />
                    </span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </GlassPanel>
  );
}
