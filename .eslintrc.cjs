module.exports = {
  root: true,
  ignorePatterns: ['dist', 'node_modules', 'skills'],
  env: { browser: true, es2021: true },
  // Build-time constants from vite.config.js (define).
  globals: { __HAS_AMBIENT__: 'readonly', __TEA_SOUNDS__: 'readonly' },
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react/jsx-runtime',
    'plugin:react-hooks/recommended',
  ],
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  settings: { react: { version: 'detect' } },
  plugins: ['react-refresh'],
  rules: {
    'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    'react/prop-types': 'off',
    'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
  },
};
