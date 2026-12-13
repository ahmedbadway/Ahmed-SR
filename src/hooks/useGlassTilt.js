import { useRef } from 'react';
import { prefersReducedMotion } from './useReducedMotion.js';

const FINE_POINTER = '(hover: hover) and (pointer: fine)';

// Desktop mouse only: a glass card leans toward the pointer and a soft light
// (the glare layer) follows it. Styles go straight onto the two elements,
// outside React's render; the card's CSS transition smooths each new target.
// Touch, pen and reduced motion get a still card.
//
// Spread `handlers` on the element that should catch the pointer (the card's
// slot, so the hit area never tilts away from the mouse), `cardRef` on the
// .glass-card and `glareRef` on GlassLayers.
export function useGlassTilt(tilt = 6) {
  const cardRef = useRef(null);
  const glareRef = useRef(null);
  const active = useRef(false);

  const onPointerEnter = (event) => {
    active.current =
      event.pointerType === 'mouse' && window.matchMedia(FINE_POINTER).matches && !prefersReducedMotion();
  };
  const onPointerMove = (event) => {
    const card = cardRef.current;
    if (!active.current || !card) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const px = x / box.width - 0.5;
    const py = y / box.height - 0.5;
    card.style.transform = `perspective(1100px) rotateX(${(-py * tilt * 0.8).toFixed(2)}deg) rotateY(${(px * tilt).toFixed(2)}deg)`;
    if (glareRef.current) glareRef.current.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
    card.dataset.lit = '';
  };
  const onPointerLeave = () => {
    const card = cardRef.current;
    if (!card) return;
    card.style.transform = '';
    delete card.dataset.lit;
  };

  return { cardRef, glareRef, handlers: { onPointerEnter, onPointerMove, onPointerLeave } };
}
