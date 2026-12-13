// The "tap the glowing things" hint shows once ever. An inline script in
// index.html adds `hint-seen` to <html> before the first paint for returning
// visitors; this removes the hint after the first interaction and remembers
// it. Plain DOM, so React's tree (and hydration) never depends on storage.
const KEY = 'ab-hint-seen';

export function dismissHint() {
  const root = document.documentElement;
  if (root.classList.contains('hint-seen')) return;
  root.classList.add('hint-seen');
  try {
    window.localStorage.setItem(KEY, '1');
  } catch {
    /* storage disabled: the hint simply returns on the next visit */
  }
}
