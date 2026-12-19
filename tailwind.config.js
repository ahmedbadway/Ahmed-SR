/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // All colors are sourced from CSS variables defined in src/styles/index.css.
        // This keeps a single OKLCH source of truth and avoids hardcoded hex in components.
        gold: 'var(--gold)',
        ink: 'var(--text)',
        muted: 'var(--text-muted)',
        faint: 'var(--text-faint)',
      },
      fontFamily: {
        // AB Sans (index.css) covers Latin only, so Arabic glyphs fall through
        // to the next face via unicode-range and one stack serves both
        // languages: Reem Kufi for display, Alexandria for running text.
        // `font-display` also widens AB Sans (font-stretch, set in index.css).
        display: ['"AB Sans"', '"Reem Kufi Variable"', 'system-ui', 'sans-serif'],
        sans: ['"AB Sans"', '"Alexandria Variable"', 'system-ui', 'sans-serif'],
        // Labels and figures. Arabic labels switch to Alexandria (index.css).
        mono: ['"Geist Mono Variable"', 'ui-monospace', 'monospace'],
      },
      letterSpacing: {
        display: '-0.025em',
      },
    },
  },
};
