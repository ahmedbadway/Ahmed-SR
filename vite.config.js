import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The radio only plays once the track exists; until then it shows a waiting
// state with no <audio>, so a missing file costs no request and no console
// error. Add public/audio/ambient.mp3 and rebuild.
const HAS_AMBIENT = existsSync(new URL('./public/audio/ambient.mp3', import.meta.url));

// The tea page's sounds (utils/TeaSounds.js), the same way: only the files
// that are in public/audio/tea/ at build time are ever requested.
const TEA_SOUNDS = ['leaves', 'cube', 'pour', 'clink'].filter((name) =>
  existsSync(new URL(`./public/audio/tea/${name}.mp3`, import.meta.url))
);

// GitHub Pages serves this project under /Ahmed-SR/ (the repo name).
// base must match the repo path so asset URLs resolve in production.
export default defineConfig(({ isSsrBuild }) => ({
  base: '/Ahmed-SR/',
  plugins: [react()],
  define: {
    __HAS_AMBIENT__: JSON.stringify(HAS_AMBIENT),
    __TEA_SOUNDS__: JSON.stringify(TEA_SOUNDS),
  },
  build: {
    // Vite 7 only targets iOS 16 and up by default. Keep the Vite 5 list so older
    // iPhones still open the site.
    target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
    outDir: isSsrBuild ? 'dist-ssr' : 'dist',
    sourcemap: false,
    // The SSR pass only feeds scripts/prerender.mjs; it must not wipe the
    // client build in dist/.
    emptyOutDir: true,
    rollupOptions: isSsrBuild
      ? {}
      : {
          output: {
            manualChunks: {
              vendor: ['react', 'react-dom'],
            },
          },
        },
  },
}));
