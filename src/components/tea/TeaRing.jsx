import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { orbitPoint } from '../../data/TeaGeometry.js';
import TeaMark from './TeaMark.jsx';

// How fast the bubbles circle the glass (degrees per second), and how far
// apart they start: five bubbles, a fifth of the circle each.
const SPEED = 6;
const SPACING = 72;
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'; // --ease-out
const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)'; // --ease-in-out

const place = (x, y) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;

// Puts every bubble of the list at its angle on the orbit.
function placeAll(list, layout, angles) {
  [...(list?.children ?? [])].forEach((item, i) => {
    const p = orbitPoint(layout, angles[i]);
    item.style.transform = place(p.x, p.y);
  });
}

// One question's five answers, as glass bubbles circling the glass. They
// pop in one after another and drift slowly round; pointing at one, or
// moving to one with the keyboard, holds them still, so nothing moves under
// a finger or a focus ring. A tap sends the chosen bubble to `into` (the
// glass, or its picked circle when an answer changes) while the others fade
// away; onPick runs at once, so the glass can start its part. After the
// pick the bubbles stay focusable but do nothing (aria-disabled), so focus
// is never dropped while they fade. Reduced motion: the bubbles stand still
// and only fade.
export default function TeaRing({ question, options, layout, offset, picked, reduce, labelledBy, into, onPick }) {
  const listRef = useRef(null);
  const [chosen, setChosen] = useState(null);
  const held = useRef(false);
  const angles = useRef(options.map((_, i) => offset + i * SPACING));
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const items = () => [...(listRef.current?.children ?? [])];

  // Placed before the first paint, and again whenever the layout changes.
  useLayoutEffect(() => {
    if (!chosen) placeAll(listRef.current, layout, angles.current);
  }, [layout, chosen]);

  // The drift.
  useEffect(() => {
    if (reduce || chosen) return undefined;
    let frame = 0;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      if (!held.current) {
        angles.current = angles.current.map((a) => a + SPEED * dt);
        placeAll(listRef.current, layoutRef.current, angles.current);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduce, chosen]);

  // In: one after another.
  useEffect(() => {
    items().forEach((item, i) => {
      item.firstElementChild.animate(
        reduce
          ? [{ opacity: 0 }, { opacity: 1 }]
          : [
              { opacity: 0, transform: 'scale(0.5)' },
              { opacity: 1, transform: 'scale(1)' },
            ],
        { delay: i * 70, duration: 500, easing: EASE_OUT, fill: 'backwards' }
      );
    });
  }, [reduce]);

  const pick = (id, index) => {
    if (chosen) return;
    setChosen(id);
    onPick(id);
    items().forEach((item, i) => {
      const bubble = item.firstElementChild;
      if (i !== index) {
        bubble.animate([{ opacity: 1 }, { opacity: 0, transform: reduce ? 'none' : 'scale(0.6)' }], {
          duration: 450,
          easing: EASE_OUT,
          fill: 'forwards',
        });
        return;
      }
      if (reduce) {
        bubble.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease', fill: 'forwards' });
        return;
      }
      // The chosen one flies to `into` and melts into it.
      const from = orbitPoint(layoutRef.current, angles.current[i]);
      item.animate([{ transform: place(from.x, from.y) }, { transform: place(into.x, into.y) }], {
        duration: 550,
        easing: EASE_IN_OUT,
        fill: 'forwards',
      });
      bubble.animate(
        [
          { opacity: 1, transform: 'scale(1)' },
          { opacity: 1, transform: 'scale(1.1)', offset: 0.25 },
          { opacity: 0, transform: 'scale(0.35)' },
        ],
        { duration: 600, easing: 'ease-in', fill: 'forwards' }
      );
    });
  };

  return (
    <ul
      ref={listRef}
      className="tea-ring"
      aria-labelledby={labelledBy}
      data-question={question}
      style={{ '--chip': `${layout.chip.toFixed(1)}px` }}
      onPointerOver={() => {
        held.current = true;
      }}
      onPointerOut={() => {
        held.current = false;
      }}
      onFocus={(event) => {
        held.current = event.target.matches(':focus-visible');
      }}
      onBlur={() => {
        held.current = false;
      }}
    >
      {options.map((option, i) => (
        <li key={option.id} className="tea-orbit">
          <button
            type="button"
            className="tea-bubble"
            aria-pressed={picked === option.id}
            aria-disabled={chosen ? 'true' : undefined}
            onClick={() => pick(option.id, i)}
          >
            <TeaMark question={question} id={option.id} size={Math.round(layout.chip * 0.28)} />
            <span className="tea-bubble-label">{option.label}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
