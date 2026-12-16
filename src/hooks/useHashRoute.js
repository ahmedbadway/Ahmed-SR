import { useSyncExternalStore } from 'react';

// Minimal, dependency-free hash router.
//   '/'          the rooftop scene (default)
//   '/work'      scene + Work panel
//   '/about'     scene + About panel
//   '/contact'   scene + Contact panel
//   '/build'     scene + the tea page (Build your design)
//
// Works on GitHub Pages with no server rewrites because the fragment is
// client-only and base-path independent. Anything that isn't a real route
// ('#main', '#/nope', ...) falls back to the scene.
// Every route opens a panel over the scene.
export const PANEL_ROUTES = ['/work', '/about', '/contact', '/build'];

function readRoute() {
  if (typeof window === 'undefined') return '/';
  const raw = window.location.hash.replace(/^#/, '');
  return PANEL_ROUTES.find((r) => raw === r || raw.startsWith(`${r}/`) || raw.startsWith(`${r}?`)) ?? '/';
}

// One shared store, so every caller agrees on the current and previous route.
let current = readRoute();
// The route before the current one in this page session; null until the first
// change. A panel whose previous route was the scene closes with history.back(),
// so Back and Forward stay meaningful; a deep-linked panel replaces itself
// with the scene instead of leaving the site.
let previous = null;
const listeners = new Set();

function sync() {
  const next = readRoute();
  if (next === current) return;
  previous = current;
  current = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  if (listeners.size === 0) window.addEventListener('hashchange', sync);
  listeners.add(listener);
  // The hash may have changed between module load and the first subscribe.
  sync();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('hashchange', sync);
  };
}

export function useHashRoute() {
  // The prerendered HTML is always the scene with every panel closed, so the
  // server snapshot is '/'; a deep link opens its panel right after hydration.
  return useSyncExternalStore(subscribe, () => current, () => '/');
}

// True once the visitor has moved between routes in this page session (a
// deep link on first load is not a move). Read it in effects, not in render.
export function hasNavigated() {
  return previous !== null;
}

export function navigate(route, { replace = false } = {}) {
  if (replace) {
    window.history.replaceState(window.history.state, '', `#${route}`);
    sync();
    return;
  }
  window.location.hash = route;
}

export function closePanel() {
  if (previous === '/') window.history.back();
  else navigate('/', { replace: true });
}

// The element that opened the current panel, so focus can go back to it when
// the panel closes (Safari does not focus links and buttons on click, so the
// browser's own focus restore cannot be relied on).
let opener = null;
export function setOpener(element) {
  opener = element;
}
export function peekOpener() {
  return opener?.isConnected ? opener : null;
}
export function takeOpener() {
  const element = peekOpener();
  opener = null;
  return element;
}
