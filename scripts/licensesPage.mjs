/**
 * Emits `licenses.html` next to the built game: the license and copyright text
 * of every package in the bundle, plus the bundled font's. The package list
 * comes from Vite's `build.license` JSON output, so it follows the bundle.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** The file Vite's license collection writes; this plugin turns it into the page. */
export const LICENSE_DATA_FILE = 'licenses.json';

const ROOT = resolve(import.meta.dirname, '..');

/** License texts for packages published without a license file. */
const MISSING_TEXTS = {
  'solid-js': 'vendor/licenses/solid.txt',
  '@solidjs/web': 'vendor/licenses/solid.txt',
};

/** Vendored assets that need their license shipped with them. */
const ASSETS = [
  { title: 'Atkinson Hyperlegible Next (SIL OFL 1.1)', file: 'src/assets/fonts/atkinson-hyperlegible-next/OFL.txt' },
];

const read = (file) => readFileSync(resolve(ROOT, file), 'utf8').trim();

const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const section = (title, text) => `<h2>${escapeHtml(title)}</h2>\n<pre>${escapeHtml(text)}</pre>`;

function page(packages) {
  const sections = packages.map(({ name, version, identifier, text }) => {
    const fallback = MISSING_TEXTS[name];
    const body = text ?? (fallback && read(fallback));
    if (!body) {
      throw new Error(`No license text for bundled package ${name}: add one to MISSING_TEXTS in scripts/licensesPage.mjs.`);
    }

    return section(`${name} ${version} (${identifier ?? 'see text'})`, body);
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Aether Rising Idle: third-party licenses</title>
<style>
body { font-family: system-ui, sans-serif; max-width: 80ch; margin: 0 auto; padding: 1rem; }
pre { white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
</head>
<body>
<h1>Third-party licenses</h1>
<p>The licenses of the libraries and font shipped with Aether Rising Idle.</p>
${[...ASSETS.map(({ title, file }) => section(title, read(file))), ...sections].join('\n')}
</body>
</html>
`;
}

export function licensesPage() {
  return {
    name: 'licenses-page',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const data = bundle[LICENSE_DATA_FILE];
        if (!data) {
          throw new Error(`${LICENSE_DATA_FILE} is missing from the bundle; check build.license.`);
        }
        delete bundle[LICENSE_DATA_FILE];
        this.emitFile({ type: 'asset', fileName: 'licenses.html', source: page(JSON.parse(data.source)) });
      },
    },
  };
}
