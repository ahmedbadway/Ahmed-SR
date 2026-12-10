// onError handler for cover images: a missing or renamed file hides the
// <img> (keeping its box) instead of showing the browser's broken-image icon,
// so whatever sits behind it (surface color, project name) shows through.
export function hideBrokenImage(event) {
  event.currentTarget.style.visibility = 'hidden';
}
