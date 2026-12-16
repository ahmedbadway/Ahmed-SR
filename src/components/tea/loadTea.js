import { GLASS_SRC, HERO_GLASS_SRC } from '../../data/TeaGeometry.js';

// The tea page is loaded on demand: most visits never open it, so it stays
// out of the first bundle (App.jsx).
export const loadTeaPanel = () => import('./TeaPanel.jsx');

// How long after the page has loaded the tea page is fetched anyway.
const WARM_MS = 3000;

let warmed = false;

// Fetches the tea page with the pictures its first moment needs (the glass
// painted on the table and the empty glass), so the first lift does not wait
// for them. Once: the browser keeps them. The scene calls it as soon as the
// visitor goes for the tea (HeroScene.jsx).
export function warmTea() {
  if (warmed) return;
  warmed = true;
  loadTeaPanel().catch(() => {
    // Fetched again when the tea is tapped.
    warmed = false;
  });
  [HERO_GLASS_SRC, GLASS_SRC.empty].forEach((src) => {
    const image = new Image();
    image.decoding = 'async';
    image.src = src;
  });
}

// Warms the tea page a little after the site has loaded, when nothing else
// is loading. Returns a cleanup for an effect.
export function warmTeaLater() {
  let timer = 0;
  const later = () => {
    timer = window.setTimeout(warmTea, WARM_MS);
  };
  if (document.readyState === 'complete') later();
  else window.addEventListener('load', later, { once: true });
  return () => {
    window.removeEventListener('load', later);
    window.clearTimeout(timer);
  };
}
