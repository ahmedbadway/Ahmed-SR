import { useRef, useState } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';
import { useLang } from '../../i18n/LanguageProvider.jsx';
import { closePanel, takeOpener } from '../../hooks/useHashRoute.js';
import { projects, coverSmall } from '../../data/projects.js';
import GlassPanel, { CloseButton } from './GlassPanel.jsx';
import Logo from '../Logo.jsx';

const TABS = ['about', 'services', 'process'];

// Plain facts instead of headline stats: a buyer learns more from "which
// industries" than from a count of them.
const FACTS = ['sites', 'industries', 'languages', 'stack'];

// Each service links to the real projects that prove it.
const SERVICES = [
  { key: 'clinics', projectIds: ['dr-galal', 'moghazy'] },
  { key: 'commerce', projectIds: ['elo', 'apothy', 'dasani', 'lufara'] },
  { key: 'studios', projectIds: ['amr-ziada', 'hosni-arc', 'nefeera'] },
  { key: 'personal', projectIds: ['amr-samir'] },
];

const STEPS = ['brief', 'direction', 'build', 'launch'];

const meObject = () => takeOpener() ?? document.querySelector('.scene-hit[data-obj="me"]');

// Me -> About: a personal note on glass, with three tabs. All three tab
// panels are in the HTML (the inactive ones `hidden`), so search engines and
// the prerender see every word.
export default function AboutPanel({ open }) {
  const { t, lang, dir } = useLang();
  const [tab, setTab] = useState('about');
  const tabRefs = useRef({});

  // WAI-ARIA tabs: arrows move and select (mirrored under RTL), Home/End jump.
  const onKeyDown = (event) => {
    const index = TABS.indexOf(tab);
    const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    let next = null;
    if (event.key === forward) next = (index + 1) % TABS.length;
    else if (event.key === back) next = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TABS.length - 1;
    if (next === null) return;
    event.preventDefault();
    setTab(TABS[next]);
    tabRefs.current[TABS[next]]?.focus();
  };

  // Arabic has six plural forms (Intl picks one, two, few or many), so the
  // count's noun comes from its own key instead of a fixed "{count} sites".
  const count = projects.length;
  const sitesLabel = t(`about.sites.${new Intl.PluralRules(lang).select(count)}`).replace('{count}', count);

  return (
    <GlassPanel
      open={open}
      onClose={closePanel}
      returnFocus={meObject}
      label={t('nav.about')}
      cardClassName="note-card"
    >
      <div className="note-head">
        <div role="tablist" aria-label={t('about.tabs')} className="segmented">
          {TABS.map((key) => (
            <button
              key={key}
              ref={(el) => {
                tabRefs.current[key] = el;
              }}
              type="button"
              role="tab"
              id={`about-tab-${key}`}
              aria-selected={tab === key}
              aria-controls={`about-panel-${key}`}
              tabIndex={tab === key ? 0 : -1}
              onClick={() => setTab(key)}
              onKeyDown={onKeyDown}
            >
              {t(`about.tab.${key}`)}
            </button>
          ))}
        </div>
        <CloseButton onClick={closePanel} />
      </div>

      <div className="note-body">
        <section
          role="tabpanel"
          id="about-panel-about"
          aria-labelledby="about-tab-about"
          hidden={tab !== 'about'}
          tabIndex={0}
          className="note-panel"
        >
          <p className="text-pretty font-display text-[clamp(1.35rem,2.6vw,1.75rem)] font-medium leading-[1.4] tracking-tight text-ink">
            {t('about.body')}
          </p>
          <dl className="mt-9 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {FACTS.map((key) => (
              <div key={key} className="border-t border-[var(--glass-border)] pt-4">
                <dt className="font-mono text-[0.8rem] text-gold">{t(`about.fact.${key}.label`)}</dt>
                <dd className="mt-2 text-pretty leading-snug text-ink">
                  {t(`about.fact.${key}.value`).replace('{sites}', sitesLabel)}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-10 flex items-center gap-3 text-sm text-muted">
            <Logo />
            <span aria-hidden="true">/</span>
            <span>{t('footer.place')}</span>
          </div>
        </section>

        <section
          role="tabpanel"
          id="about-panel-services"
          aria-labelledby="about-tab-services"
          hidden={tab !== 'services'}
          tabIndex={0}
          className="note-panel"
        >
          <p className="text-pretty text-lg leading-relaxed text-muted">{t('services.lead')}</p>
          <ul className="mt-4">
            {SERVICES.map((service) => {
              const built = service.projectIds.map((id) => projects.find((p) => p.id === id)).filter(Boolean);
              return (
                <li key={service.key} className="border-t border-[var(--glass-border)] py-6 first:border-t-0">
                  <h3 className="font-display text-[1.3rem] font-semibold leading-tight tracking-tight text-ink">
                    {t(`services.${service.key}.title`)}
                  </h3>
                  <p className="mt-2 text-pretty leading-relaxed text-muted">{t(`services.${service.key}.body`)}</p>
                  <p className="mt-4 font-mono text-xs text-faint">{t('services.builtFor')}</p>
                  <ul className="mt-2.5 flex flex-wrap gap-2">
                    {built.map((p) => (
                      <li key={p.id}>
                        <a href={p.url} target="_blank" rel="noopener noreferrer" className="project-chip group">
                          <img
                            src={coverSmall(p.image)}
                            width="800"
                            height="500"
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="h-7 w-10 rounded-full object-cover object-top"
                          />
                          {p.name}
                          <ArrowUpRight size={13} weight="bold" aria-hidden="true" className="text-faint rtl:-scale-x-100" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
          <a href="#/build" className="btn btn-ghost mt-2">
            {t('nav.cta')}
            <ArrowUpRight size={16} weight="bold" aria-hidden="true" className="rtl:-scale-x-100" />
          </a>
        </section>

        <section
          role="tabpanel"
          id="about-panel-process"
          aria-labelledby="about-tab-process"
          hidden={tab !== 'process'}
          tabIndex={0}
          className="note-panel"
        >
          <h3 className="font-display text-[clamp(1.5rem,3vw,1.9rem)] font-semibold leading-tight tracking-tight text-ink">
            {t('process.title')}
          </h3>
          <ol className="mt-6">
            {STEPS.map((step, i) => (
              <li key={step} className="process-step">
                <span aria-hidden="true" className="font-mono text-sm tabular-nums text-gold">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <h4 className="font-display text-lg font-semibold text-ink">{t(`process.${step}.title`)}</h4>
                  <p className="mt-1.5 text-pretty leading-relaxed text-muted">{t(`process.${step}.body`)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </GlassPanel>
  );
}
