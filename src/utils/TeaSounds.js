// Optional sounds for the tea page: the dry tea falling in (leaves), a sugar
// cube landing (cube), the hot water (pour) and the spoon against the glass
// (clink). Each one is a short file in public/audio/tea/ (leaves.mp3,
// cube.mp3, pour.mp3, clink.mp3). __TEA_SOUNDS__ (vite.config.js) lists the
// ones that were there at build time, so a missing file is never requested
// and the page is simply quiet without it.
//
// The files are fetched when the page opens (warmTeaSounds), but the audio
// itself only starts from a tap (wakeTeaSounds): browsers let sound begin
// only from one.
const NAMES = __TEA_SOUNDS__;
const VOLUME = 0.55;

let files = null; // name -> Promise<ArrayBuffer | null>
let context = null;
const buffers = new Map();
const playing = new Set();

export function warmTeaSounds() {
  if (files || !NAMES.length || typeof window === 'undefined') return;
  files = new Map(
    NAMES.map((name) => [
      name,
      fetch(`${import.meta.env.BASE_URL}audio/tea/${name}.mp3`)
        .then((response) => (response.ok ? response.arrayBuffer() : null))
        .catch(() => null),
    ])
  );
}

// Call from a tap.
export function wakeTeaSounds() {
  if (!NAMES.length || typeof window === 'undefined' || !window.AudioContext) return;
  warmTeaSounds();
  if (!context) {
    context = new window.AudioContext();
    files.forEach((file, name) => {
      file
        .then((data) => (data ? context.decodeAudioData(data) : null))
        .then((buffer) => {
          if (buffer) buffers.set(name, buffer);
        })
        .catch(() => {
          /* a sound that cannot be read stays silent */
        });
    });
  }
  if (context.state === 'suspended') context.resume().catch(() => {});
}

// Plays `name` `delay` ms from now, on the audio clock, so it lands on the
// moment of the animation it belongs to.
export function playTeaSound(name, delay = 0) {
  const buffer = buffers.get(name);
  if (!context || !buffer) return;
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  gain.gain.value = VOLUME;
  source.connect(gain).connect(context.destination);
  source.addEventListener('ended', () => playing.delete(source));
  playing.add(source);
  source.start(context.currentTime + delay / 1000);
}

// Silences everything still waiting to play (the page closed mid-stir).
export function stopTeaSounds() {
  playing.forEach((source) => {
    try {
      source.stop();
    } catch {
      /* already stopped */
    }
  });
  playing.clear();
}
