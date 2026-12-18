import { useEffect, useRef } from 'react';
import { X } from '@phosphor-icons/react';
import { useLang } from '../../i18n/LanguageProvider.jsx';
import { hasNavigated, peekOpener } from '../../hooks/useHashRoute.js';
import { prefersReducedMotion } from '../../hooks/useReducedMotion.js';

// Frosted-glass panel on a native modal <dialog>: the browser gives the focus
// trap, Escape and the inert page for free. The dialog covers the viewport
// (transparent); the glass card sits inside it, so a click on the dialog
// itself is a click outside the card and closes it.
//
// `open` comes from the route (or, for the menu, from state). Every way of
// closing (X, Escape, outside click, browser Back) ends in the same place:
// the route changes, the dialog closes, and focus goes back to the object
// that opened it (returnFocus), never to the top of the page.
//
// variant: 'card' (centred card, bottom sheet on phones), 'menu' (drops from
// the menu button), 'full' (the Work page).
//
// backdrop: an optional layer behind the card, inside the dialog (Work puts
// its sites' backgrounds there).
export default function GlassPanel({
  id,
  open,
  onClose,
  returnFocus,
  label,
  labelledBy,
  variant = 'card',
  zoom = false,
  cardClassName = '',
  backdrop = null,
  children,
}) {
  const dialogRef = useRef(null);
  const cardRef = useRef(null);
  // A press that starts inside the card and ends outside it (selecting text,
  // say) must not count as a click outside.
  const pressedOutside = useRef(false);
  const openRef = useRef(open);
  const closeRef = useRef(onClose);
  const focusRef = useRef(returnFocus);
  closeRef.current = onClose;
  focusRef.current = returnFocus;

  useEffect(() => {
    openRef.current = open;
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      // Work dives in with the camera (utils/WorkRail.js), so its dialog is
      // on screen at once and reveals itself; a deep link or reduced motion
      // fades it in.
      if (zoom && hasNavigated() && !prefersReducedMotion()) dialog.dataset.zoom = '';
      else delete dialog.dataset.zoom;
      dialog.showModal();
      growFrom(peekOpener(), cardRef.current);
    } else if (!open && dialog.open) {
      delete dialog.dataset.zoom;
      dialog.close();
    }
  }, [open, zoom]);

  // Escape (and any other close the browser does on its own) goes through the
  // same path as the X: tell the owner, which updates the route or state.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const onNativeClose = () => {
      const target = focusRef.current?.();
      target?.focus({ preventScroll: true });
      if (openRef.current) closeRef.current();
    };
    dialog.addEventListener('close', onNativeClose);
    return () => dialog.removeEventListener('close', onNativeClose);
  }, []);

  return (
    <dialog
      id={id}
      ref={dialogRef}
      className="panel"
      data-variant={variant}
      aria-label={label}
      aria-labelledby={labelledBy}
      onPointerDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && pressedOutside.current) closeRef.current();
        pressedOutside.current = false;
      }}
    >
      {backdrop}
      <div ref={cardRef} className={`panel-card glass-panel ${cardClassName}`}>
        {children}
      </div>
    </dialog>
  );
}

// The card scales up from the side its opener sits on, so a panel reads as
// coming out of the object that was tapped.
function growFrom(opener, card) {
  if (!opener || !card) return;
  const o = opener.getBoundingClientRect();
  const c = card.getBoundingClientRect();
  if (!c.width || !c.height) return;
  const clamp = (v) => Math.min(130, Math.max(-30, v));
  const x = clamp(((o.left + o.width / 2 - c.left) / c.width) * 100);
  const y = clamp(((o.top + o.height / 2 - c.top) / c.height) * 100);
  card.style.setProperty('--origin', `${x.toFixed(1)}% ${y.toFixed(1)}%`);
}

export function CloseButton({ onClick, label, className = '', autoFocus = false }) {
  const { t } = useLang();
  return (
    <button
      type="button"
      onClick={onClick}
      autoFocus={autoFocus}
      aria-label={label ?? t('panel.close')}
      className={`glass-button grid h-11 w-11 shrink-0 place-items-center rounded-full ${className}`}
    >
      <X size={18} weight="bold" aria-hidden="true" />
    </button>
  );
}
