// The back of the rooftop, where About lives (Ahmed, 2026-12-15): Ahmed from
// behind on the same rooftop at night, hands behind his head, looking at the
// pyramids. An image edit of the hero (Higgsfield, Nano Banana), so the place,
// the light and the lanterns match the scene on the front. No face and no
// lettering in the picture: the words are text, in both languages.
//
// Every position is a percent of the picture, like SceneGeometry.js, so a
// bigger export of the same picture drops in without touching this file.

// Optional chaining keeps this importable from plain Node scripts.
const base = import.meta.env?.BASE_URL ?? '/';

export const BACK = {
  src: `${base}about/about-back.webp`,
  width: 1344,
  height: 768,
};
export const BACK_RATIO = BACK.width / BACK.height;

// The bare face of the parapet just left of the lower lantern, where the
// lantern light carries the numbers. Measured on the 1344x768 picture: the
// face runs from x 684 to 1046 and from y 481 down to 586 on its left edge;
// its top edge climbs 15px over that run (the wall turns away from the
// camera), so the text leans with it.
export const WALL = {
  x: (684 / 1344) * 100,
  y: (481 / 768) * 100,
  w: (362 / 1344) * 100,
  h: (105 / 768) * 100,
  skew: 2.6, // degrees, the average lean of the wall's top and bottom edges
};

// Landscape screens show the whole picture (cover, anchored to the bottom),
// cropping 30% of any overflow from the left and 70% from the right, so Ahmed
// and the wall both stay in view. Narrower screens cannot hold both, so the
// camera starts on Ahmed and pans to the wall: the picture's left edge moves
// from 6.7% to 49.85% of its width (as far as the picture allows).
export const CROP_LEFT = 0.3;
export const PAN = { from: 0.067, to: 0.4985 };

// The screens that pan: anything narrower than 5:4. Wider than that, the
// cover crop above keeps the whole wall on screen.
export const PAN_QUERY = '(max-aspect-ratio: 5/4)';
