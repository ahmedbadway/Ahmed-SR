// The "tap the glowing things" hint shows on every new visit (Ahmed,
// 2026-12-13), until the first interaction. It is remembered for the tab's
// session only: a reload or a trip to /build and back keeps it hidden, a new
// visit shows it again. An inline script in index.html adds `hint-seen` to
// <html> before the first paint; this removes the hint after the first
// interaction and remembers it. Plain DOM, so React's tree (and hydration) never depends on storage.
const KEY = 'ab-hint-seen';

export function dismissHint() {
  const root = document.documentElement;
  if (root.classList.contains('hint-seen')) return;
  root.classList.add('hint-seen');
  try {
    window.sessionStorage.setItem(KEY, '1');
  } catch {
    /* storage disabled: the hint simply returns on the next load */
  }
}
