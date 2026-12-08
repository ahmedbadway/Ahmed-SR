import { useCallback, useEffect, useRef, useState } from 'react';

// Drives a step-by-step timeline from scroll position without a scroll
// listener. One IntersectionObserver watches a thin "reading line" across the
// viewport; whichever marker crosses it becomes the active step.
//
// Two marker sets, chosen by the same media query the CSS uses for the pin:
// - pinned (wide screens, motion allowed): invisible sentinels stacked in the
//   tall wrapper behind the sticky stage, line at the middle of the screen;
// - flow (narrow screens): the steps themselves, line a little below middle.
// With reduced motion every step is shown at once and nothing is observed.
const PIN_QUERY = '(min-width: 1024px) and (prefers-reduced-motion: no-preference)';
const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';

function useMedia(query) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [query]);
  return matches;
}

export function useTimelineStep(count) {
  const [active, setActive] = useState(-1);
  // Highest step reached so far: text that has been read never hides again.
  const [seen, setSeen] = useState(-1);
  const pinned = useMedia(PIN_QUERY);
  const reduce = useMedia(REDUCE_QUERY);
  const sentinels = useRef([]);
  const steps = useRef([]);

  useEffect(() => {
    if (reduce) {
      setActive(count - 1);
      return undefined;
    }
    const els = (pinned ? sentinels : steps).current.slice(0, count).filter(Boolean);
    if (!els.length || typeof IntersectionObserver === 'undefined') {
      setActive(count - 1);
      return undefined;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const i = els.indexOf(entry.target);
          if (i < 0) continue;
          if (entry.isIntersecting) {
            setActive(i);
            continue;
          }
          const line = entry.rootBounds ? entry.rootBounds.top : window.innerHeight / 2;
          if (entry.boundingClientRect.top >= line) {
            // The marker is below the line again: the visitor scrolled back.
            setActive((a) => Math.min(a, i - 1));
          } else {
            // Already above the line (e.g. the page loaded further down).
            setActive((a) => Math.max(a, i));
          }
        }
      },
      { rootMargin: pinned ? '-50% 0px -49% 0px' : '-55% 0px -44% 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [count, pinned, reduce]);

  useEffect(() => {
    setSeen((s) => Math.max(s, active));
  }, [active]);

  const sentinelRef = useCallback((i) => (el) => {
    sentinels.current[i] = el;
  }, []);
  const stepRef = useCallback((i) => (el) => {
    steps.current[i] = el;
  }, []);

  return { active, seen, sentinelRef, stepRef };
}
