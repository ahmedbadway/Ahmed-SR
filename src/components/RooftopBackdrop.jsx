import { SCENE_HEIGHT, SCENE_WIDTH, maskLayer } from '../data/SceneGeometry.js';

// The rooftop at night, laid behind a page so its glass cards have something
// to frost: the lanterns, the pyramids and the laptop glow come through as
// colour. It is the scene the visitor has already loaded, so it costs no new
// request. Decorative: hidden from assistive tech. `variant` picks how much
// of the picture shows (see .rooftop in index.css).
const PHOTO = maskLayer('hero-scene');

export default function RooftopBackdrop({ variant = 'work' }) {
  return (
    <div className="rooftop" data-variant={variant} aria-hidden="true">
      <img src={PHOTO} width={SCENE_WIDTH} height={SCENE_HEIGHT} alt="" decoding="async" />
    </div>
  );
}
