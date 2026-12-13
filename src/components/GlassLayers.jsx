// The three light layers every .glass-card carries: the iridescent rim on its
// edge, a still sheen, and the glare that follows the mouse (useGlassTilt).
// Decorative only, so hidden from assistive tech. Put them first in the card.
export default function GlassLayers({ glareRef }) {
  return (
    <>
      <span className="glass-rim" aria-hidden="true" />
      <span className="glass-sheen" aria-hidden="true" />
      <span ref={glareRef} className="glass-glare" aria-hidden="true" />
    </>
  );
}
