import { SCENE_HEIGHT, SCENE_WIDTH, maskLayer } from '../../data/SceneGeometry.js';
import { useGlassTilt } from '../../hooks/useGlassTilt.js';
import GlassLayers from '../GlassLayers.jsx';

// The picture behind the glass is the rooftop the page has already loaded
// (pyramids, lantern, Milky Way), so the cards cost no extra request. The glass
// blurs it, so the smallest export is plenty.
const PHOTO = maskLayer('hero-scene');

// A strip of the rooftop at night at the bottom of an About tab, with a row of
// glass cards over it. Two by two from 640px; one at a time on phones, swiped
// sideways, with the next card peeking in. Used by every About tab (About,
// Services, Process), so the three read as one set.
export default function GlassStage({ children }) {
  return (
    <div className="svc-stage">
      <img
        className="svc-photo"
        src={PHOTO}
        width={SCENE_WIDTH}
        height={SCENE_HEIGHT}
        alt=""
        loading="lazy"
        decoding="async"
      />
      {children}
    </div>
  );
}

// One plain glass card in a .glass-row: the slot catches the pointer, the card
// leans toward it (desktop mouse only).
export function GlassTile({ index, className = '', children }) {
  const { cardRef, glareRef, handlers } = useGlassTilt();
  return (
    <li className="glass-slot" style={{ '--i': index }} {...handlers}>
      <div ref={cardRef} className={`glass-card glass-tile ${className}`}>
        <GlassLayers glareRef={glareRef} />
        {children}
      </div>
    </li>
  );
}
