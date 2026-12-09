import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { early } from './early.js';

// BUDWOOD_OUT puts the build somewhere else (the work machine keeps it on its fast disk).
const out = process.env.BUDWOOD_OUT ? process.env.BUDWOOD_OUT : 'dist';
const rules = fileURLToPath(new URL('../prototype/first-frame', import.meta.url));

export default defineConfig({
  // BUDWOOD_BASE: the path the site lives under, when it is not the root of its host ("/name/").
  base: process.env.BUDWOOD_BASE || '/',
  plugins: [early()],
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  server: { fs: { allow: ['..', rules] } },
  build: { outDir: out, emptyOutDir: true, target: 'es2022', sourcemap: false },
});
