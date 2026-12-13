import { useRef, useState } from 'react';
import { useLang } from '../../i18n/LanguageProvider.jsx';
import { closePanel, takeOpener } from '../../hooks/useHashRoute.js';
import { projects } from '../../data/projects.js';
import GlassPanel, { CloseButton } from './GlassPanel.jsx';
import ServiceCards from './ServiceCards.jsx';
import GlassStage, { GlassTile } from './GlassStage.jsx';
import Logo from '../Logo.jsx';

const TABS = ['about', 'services', 'process'];

// Plain facts instead of headline stats: a buyer learns more from "which
// industries" than from a count of them.
const FACTS = ['sites', 'industries', 'languages', 'stack'];

const STEPS = ['brief', 'direction', 'build', 'launch'];

const meObject = () => takeOpener() ?? document.querySelector('.scene-hit[data-obj="me"]');

// The panel unmounts while /build is open, so the open tab is kept here too:
// Back from a service card's studio link lands on the services again.
let lastTab = 'about';

// Me -> About: a personal note on glass, with three tabs. All three tab
// panels are in the HTML (the inactive ones `hidden`), so search engines and
// the prerender see every word.
export default function AboutPanel({ open }) {
  const { t, lang, dir } = useLang();
  const [tab, setTabState] = useState(lastTab);
  const tabRefs = useRef({});
  const setTab = (key) => {
    lastTab = key;
    setTabState(key);
  };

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
          <div className="mt-6 flex items-center gap-3 text-sm text-muted">
            <Logo />
            <span aria-hidden="true">/</span>
            <span>{t('footer.place')}</span>
          </div>
          <GlassStage>
            <ul className="glass-row fact-list">
              {FACTS.map((key, i) => (
                <GlassTile key={key} index={i} className="fact-card">
                  <p className="font-mono text-[0.8rem] text-gold">{t(`about.fact.${key}.label`)}</p>
                  <p className="mt-2.5 text-pretty leading-snug text-ink">
                    {t(`about.fact.${key}.value`).replace('{sites}', sitesLabel)}
                  </p>
                </GlassTile>
              ))}
            </ul>
          </GlassStage>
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
          <ServiceCards />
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
          <GlassStage>
            <ol className="glass-row">
              {STEPS.map((step, i) => (
                <GlassTile key={step} index={i} className="process-card">
                  <span aria-hidden="true" className="block font-mono text-sm tabular-nums text-gold">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h4 className="mt-3 font-display text-lg font-semibold text-ink">{t(`process.${step}.title`)}</h4>
                  <p className="mt-1.5 text-pretty leading-relaxed text-muted">{t(`process.${step}.body`)}</p>
                </GlassTile>
              ))}
            </ol>
          </GlassStage>
        </section>
      </div>
    </GlassPanel>
  );
}
