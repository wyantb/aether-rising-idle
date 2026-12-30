import { defineConfig } from 'vitest/config';
import solidPlugin from '@solidjs/vite-plugin';
import { changelogPage } from './scripts/changelogPage.mjs';
import { LICENSE_DATA_FILE, licensesPage } from './scripts/licensesPage.mjs';
import { SLOW_TESTS } from './vitest.slow.js';

export default defineConfig({
  plugins: [solidPlugin(), licensesPage(), changelogPage()],
  // Vite rewrites every asset URL to start with `base`. The default `/`
  // keeps `dev` and local `preview` working. A release is served from a
  // subfolder of a GitHub Pages project site, and from more than one, so
  // `scripts/deploy.mjs` sets `VITE_BASE=./` to make asset URLs relative.
  base: process.env.VITE_BASE ?? '/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // Collects the bundled packages' licenses for `licensesPage`.
    license: { fileName: LICENSE_DATA_FILE },
  },
  server: {
    port: 3000,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    // The pacing sim and the slow sim-style tests run on demand via
    // `npm run test:pacing` and `npm run test:slow`, never as part of the
    // default suite, `npm run check`, `test:watch`, or a bare `vitest run`.
    exclude: ['src/systems/__tests__/pacing.test.ts', ...SLOW_TESTS],
  },
});
