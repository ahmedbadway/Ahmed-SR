import { useLang } from '../i18n/LanguageProvider.jsx';
import { useReveal } from '../hooks/useReveal.js';
import { useTimelineStep } from '../hooks/useTimelineStep.js';

const STEPS = ['brief', 'direction', 'build', 'launch'];

// "The journey": a gold rail that draws from step to step as the visitor
// scrolls. When a segment finishes drawing, the next node lights up and its
// title and body come in. The active step sits on a lit panel; finished steps
// settle to quieter colors. On wide screens the stage pins (CSS sticky) while
// invisible sentinels behind it advance the steps; on narrow screens the rail
// runs vertically on the reading side. All motion is CSS transitions keyed off
// data-state, so Chrome, Safari and Firefox run the same path. See .journey in
// index.css.
function stateOf(i, active, seen) {
  if (i === active) return 'active';
  if (i < active) return 'done';
  return i <= seen ? 'seen' : 'upcoming';
}

export default function Process() {
  const { t } = useLang();
  const reveal = useReveal();
  const { active, seen, sentinelRef, stepRef } = useTimelineStep(STEPS.length);

  return (
    <section aria-labelledby="process-title" className="journey relative">
      {/* Pinned scroll length lives here; the sentinels set the pace. */}
      <div className="journey-pin relative">
        <div aria-hidden="true" className="journey-sentinels">
          {STEPS.map((step, i) => (
            <div key={step} ref={sentinelRef(i)} className="journey-sentinel" style={{ '--i': i }} />
          ))}
        </div>

        <div className="journey-stage">
          <div className="shell w-full">
            <h2
              ref={reveal}
              data-reveal
              id="process-title"
              className="max-w-[16ch] font-display text-[clamp(2.4rem,5vw,4.5rem)] font-semibold leading-[1.02] tracking-display text-ink"
            >
              {t('process.title')}
            </h2>

            <ol className="journey-list mt-14 md:mt-16 lg:mt-20">
              {STEPS.map((step, i) => {
                const state = stateOf(i, active, seen);
                return (
                  <li
                    key={step}
                    ref={stepRef(i)}
                    data-state={state}
                    className="journey-step"
                    style={{ '--enter': i === 0 ? '0ms' : '520ms' }}
                  >
                    <span aria-hidden="true" className="journey-node" />
                    {i < STEPS.length - 1 ? (
                      <span
                        aria-hidden="true"
                        className="journey-segment"
                        data-filled={i < active ? '' : undefined}
                      >
                        <span className="journey-fill" />
                        <span className="journey-comet">
                          <span className="journey-comet-dot" />
                        </span>
                      </span>
                    ) : null}

                    <div className="journey-body">
                      {/* The list is an <ol>, so the order is already
                          announced; the numeral is for the eye only. */}
                      <span aria-hidden="true" className="journey-num journey-reveal">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <h3 className="journey-title journey-reveal">{t(`process.${step}.title`)}</h3>
                      <p className="journey-text journey-reveal">{t(`process.${step}.body`)}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
