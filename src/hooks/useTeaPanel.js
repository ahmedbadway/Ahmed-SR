import { useEffect, useState } from 'react';
import { loadTeaPanel, siteAnswers } from '../components/tea/loadTea.js';
import { closePanel } from './useHashRoute.js';

// How long the tea says that its page did not open.
const SAY_MS = 4000;

// The tea page (Build) stays out of the first bundle and loads once the tea
// is tapped. That can fail, and the rooftop has to live through it, so it is
// loaded by hand: React.lazy would take the whole site down with it.
//
//  - The site still answers: this tab was opened before the last deploy and
//    its files are gone (or the browser remembers the failed one). One reload
//    brings the new ones, straight into the tea page.
//  - It does not, or the reload did not help: back to the rooftop, where the
//    tea says so and can be tapped again (HeroScene.jsx).
//
// Once loaded the page stays mounted, so it can play its way out and keeps
// the visitor's tea for the next time. Returns its component (null until it
// is needed and here) and whether it has just failed to open.
export function useTeaPanel(open) {
  const [TeaPanel, setTeaPanel] = useState(null);
  const [missed, setMissed] = useState(false);

  useEffect(() => {
    if (!open || TeaPanel) return undefined;
    // Closed again before it came: nothing to show.
    let wanted = true;
    const onLoad = (module) => {
      if (wanted) setTeaPanel(() => module.default);
    };
    const onError = async () => {
      // The history entry remembers the reload, so it can never loop.
      const reload = !window.history.state?.teaReloaded && (await siteAnswers());
      if (!wanted) return;
      if (reload) {
        window.history.replaceState({ teaReloaded: true }, '');
        window.location.reload();
        return;
      }
      setMissed(true);
      closePanel();
    };
    setMissed(false);
    loadTeaPanel().then(onLoad, onError);
    return () => {
      wanted = false;
    };
  }, [open, TeaPanel]);

  useEffect(() => {
    if (!missed) return undefined;
    const timer = window.setTimeout(() => setMissed(false), SAY_MS);
    return () => window.clearTimeout(timer);
  }, [missed]);

  return { TeaPanel, missed };
}
