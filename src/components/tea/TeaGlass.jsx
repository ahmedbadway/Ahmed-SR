import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { CUBE_SRC, GLASS, GLASS_RATIO, GLASS_SRC, LEVELS, SPOON, SPOON_SRC } from '../../data/TeaGeometry.js';
import { brew, stopBrew } from '../../utils/TeaBrew.js';

// The spoon picture is 582x483; its bowl (SPOON.pivot) rests at SPOON.rest.
const SPOON_RATIO = 582 / 483;
const pct = (fraction) => `${(fraction * 100).toFixed(3)}%`;
const SPOON_STYLE = {
  width: pct(SPOON.width),
  left: pct(SPOON.rest[0] - SPOON.pivot[0] * SPOON.width),
  top: pct(SPOON.rest[1] - (SPOON.pivot[1] * SPOON.width * GLASS_RATIO) / SPOON_RATIO),
  transformOrigin: `${pct(SPOON.pivot[0])} ${pct(SPOON.pivot[1])}`,
};

// The glass on the tea page. It rests on one picture per level (the CSS
// shows the picture named by data-level), with steam over a finished tea.
// play() runs what happens on the way to the next level (utils/TeaBrew.js):
// the leaves, the cubes, the hot water and the spoon. Its place on the
// screen comes from the page (--glass-* on .tea). Decorative: the question
// and the picked circles say the same in words.
const TeaGlass = forwardRef(function TeaGlass({ level, reduce }, ref) {
  const rootRef = useRef(null);
  const rig = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    rig.current = {
      root,
      pictures: Object.fromEntries([...root.querySelectorAll('.tea-picture')].map((img) => [img.dataset.level, img])),
      fx: root.querySelector('.tea-fx'),
      steam: root.querySelector('.tea-steam'),
      glow: root.querySelector('.tea-glow'),
      spoon: [...root.querySelectorAll('.tea-spoon img')],
      run: null,
    };
    // The cubes are made as they drop: have their picture ready.
    const cube = new Image();
    cube.src = CUBE_SRC;
    return () => stopBrew(rig.current);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      // Resolves true when the page can ask its next question, false if the
      // brew was stopped first.
      play: (question, options) => brew(rig.current, question, { ...options, reduce }),
      stop: () => stopBrew(rig.current),
    }),
    [reduce]
  );

  return (
    <div
      ref={rootRef}
      className="tea-glass"
      data-level={level}
      aria-hidden="true"
      style={{ '--tea-surface': pct(GLASS.surface) }}
    >
      <span className="tea-glow" />
      {/* One picture per level, cross-faded inside their own group
          (index.css), so a change never dims the glass. */}
      <span className="tea-pictures">
        {LEVELS.map((name) => (
          <img
            key={name}
            className="tea-picture"
            data-level={name}
            src={GLASS_SRC[name]}
            alt=""
            decoding="async"
            draggable="false"
          />
        ))}
      </span>
      <span className="tea-steam">
        <i />
        <i />
        <i />
      </span>
      <div className="tea-fx" />
      {/* Two copies of the spoon: the part above the tea, and the part in it,
          seen through the tea. */}
      {['above', 'under'].map((part) => (
        <span key={part} className="tea-spoon" data-part={part}>
          <img src={SPOON_SRC} alt="" decoding="async" draggable="false" style={SPOON_STYLE} />
        </span>
      ))}
    </div>
  );
});

export default TeaGlass;
