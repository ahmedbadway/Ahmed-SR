import { useRef } from 'react';
import { ArrowRight, ArrowUpRight, Check } from '@phosphor-icons/react';
import { useLang } from '../../i18n/LanguageProvider.jsx';
import { projects, coverSmall } from '../../data/projects.js';
import { SCENE_HEIGHT, SCENE_WIDTH, maskLayer } from '../../data/SceneGeometry.js';
import { prefersReducedMotion } from '../../hooks/useReducedMotion.js';

// Each service lists what it covers, links the live projects that prove it,
// and opens the brief builder with its project type already picked.
const SERVICES = [
  { key: 'clinics', type: 'clinic', projectIds: ['dr-galal', 'moghazy'] },
  { key: 'commerce', type: 'ecommerce', projectIds: ['elo', 'apothy', 'dasani', 'lufara'] },
  { key: 'studios', type: 'portfolio', projectIds: ['amr-ziada', 'hosni-arc', 'nefeera'] },
  { key: 'personal', type: 'portfolio', projectIds: ['amr-samir'] },
];
const FEATURES = ['f1', 'f2', 'f3'];

// The picture behind the glass is the rooftop the page has already loaded
// (pyramids, lantern, Milky Way), so the cards cost no extra request. The glass
// blurs it, so the smallest export is plenty.
const PHOTO = maskLayer('hero-scene');

// Desktop only: how far a card leans toward the cursor, in degrees at its edge.
const TILT = 6;
const FINE_POINTER = '(hover: hover) and (pointer: fine)';

function ServiceCard({ service, index }) {
  const { t } = useLang();
  const cardRef = useRef(null);
  const glareRef = useRef(null);
  const tilting = useRef(false);

  const title = t(`services.${service.key}.title`);
  const titleId = `service-${service.key}`;
  const label = t('nav.build');
  const built = service.projectIds.map((id) => projects.find((p) => p.id === id)).filter(Boolean);

  // The pane leans toward a mouse and a soft light follows it. Styles go
  // straight onto the two elements, outside React's render; a CSS transition
  // smooths each new target. Touch, pen and reduced motion get a still card.
  const onPointerEnter = (event) => {
    tilting.current =
      event.pointerType === 'mouse' && window.matchMedia(FINE_POINTER).matches && !prefersReducedMotion();
  };
  const onPointerMove = (event) => {
    const card = cardRef.current;
    if (!tilting.current || !card) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const px = x / box.width - 0.5;
    const py = y / box.height - 0.5;
    card.style.transform = `perspective(1100px) rotateX(${(-py * TILT * 0.8).toFixed(2)}deg) rotateY(${(px * TILT).toFixed(2)}deg)`;
    glareRef.current.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
    card.dataset.lit = '';
  };
  const onPointerLeave = () => {
    const card = cardRef.current;
    if (!card) return;
    card.style.transform = '';
    delete card.dataset.lit;
  };

  return (
    <li
      className="svc-slot"
      style={{ '--i': index }}
      onPointerEnter={onPointerEnter}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <article ref={cardRef} className="svc-card" aria-labelledby={titleId}>
        <span className="svc-rim" aria-hidden="true" />
        <span className="svc-sheen" aria-hidden="true" />
        <span ref={glareRef} className="svc-glare" aria-hidden="true" />

        <h3 id={titleId} className="svc-title font-display">
          {title}
        </h3>
        <span className="svc-rule" aria-hidden="true" />

        <ul className="svc-feats">
          {FEATURES.map((feature) => (
            <li key={feature} className="svc-feat">
              <span className="svc-check" aria-hidden="true">
                <Check size={12} weight="bold" />
              </span>
              <span>{t(`services.${service.key}.${feature}`)}</span>
            </li>
          ))}
        </ul>

        <div className="svc-proof">
          <p className="font-mono text-xs text-muted">{t('services.builtFor')}</p>
          <ul className="mt-2.5 flex flex-wrap gap-2">
            {built.map((p) => (
              <li key={p.id}>
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="project-chip">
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
        </div>

        <a
          href={`#/build?type=${service.type}`}
          className="svc-cta"
          aria-label={t('services.cta').replace('{service}', title)}
        >
          {/* Two copies of the label and the arrow: on hover the first rolls
              out and the second rolls in. */}
          <span className="svc-cta-label" aria-hidden="true">
            <span>{label}</span>
            <span>{label}</span>
          </span>
          <span className="svc-cta-chip" aria-hidden="true">
            <ArrowRight size={15} weight="bold" className="rtl:-scale-x-100" />
            <ArrowRight size={15} weight="bold" className="rtl:-scale-x-100" />
          </span>
        </a>
      </article>
    </li>
  );
}

// About > Services: four panes of glass over a strip of the rooftop at night.
// Two by two on tablets and up; one at a time on phones, swiped sideways,
// with the next pane peeking in.
export default function ServiceCards() {
  return (
    <div className="svc-stage">
      <img
        className="svc-photo"
        src={PHOTO}
        width={SCENE_WIDTH}
        height={SCENE_HEIGHT}
        alt=""
        loading="lazy"
        decoding="async"
      />
      <ul className="svc-grid">
        {SERVICES.map((service, index) => (
          <ServiceCard key={service.key} service={service} index={index} />
        ))}
      </ul>
    </div>
  );
}
