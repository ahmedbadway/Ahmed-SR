import { useEffect, useState } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

// Live prefers-reduced-motion flag. False on the server and on the first
// client render (hydration-safe), then follows the system setting.
export function useReducedMotion() {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(QUERY);
    const update = () => setReduce(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return reduce;
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia(QUERY).matches;
}
