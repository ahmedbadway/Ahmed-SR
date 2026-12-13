import { useEffect, useState } from 'react';

// Ahmed's local time (Africa/Cairo), refreshed on every minute boundary while
// `active` is true. Empty on the server and on the first client render, so
// the prerendered HTML never carries a stale time. Latin digits in both
// languages, matching the rest of the site's numbers.
export function useCairoTime(lang, active) {
  const [time, setTime] = useState({ text: '', iso: '' });

  useEffect(() => {
    if (!active) return undefined;
    const format = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'Africa/Cairo',
    });
    let timer = 0;
    const tick = () => {
      const now = new Date();
      setTime({ text: format.format(now), iso: now.toISOString() });
      timer = window.setTimeout(tick, 60000 - (now.getTime() % 60000) + 50);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [lang, active]);

  return time;
}
