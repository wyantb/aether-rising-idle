/**
 * Emits `changelog.html` next to the built game, rendered from `CHANGELOG.md`.
 * The Markdown file is the only source; it supports what its header lists.
 * The page links the game's own stylesheet, and takes the theme and font from
 * `?mode=` and `?font=`; a missing or unknown value gets the game's default.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DEFAULT_FONT_CHOICE, FONT_CHOICES } from '../src/data/settings.js';

const SOURCE = resolve(import.meta.dirname, '..', 'CHANGELOG.md');

const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const inline = (text) => escapeHtml(text).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');

function render(markdown) {
  const html = [];
  // The open paragraph or list item, and whether a list is open around it.
  let block = null;
  let inList = false;

  const closeBlock = () => {
    if (block) {
      html.push(`<${block.tag}>${inline(block.lines.join(' '))}</${block.tag}>`);
      block = null;
    }
  };
  const closeList = () => {
    closeBlock();
    if (inList) {
      html.push('</ul>');
      inList = false;
    }
  };

  for (const line of markdown.replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
    const heading = /^## +(.*)/.exec(line);
    const item = /^[-*] +(.*)/.exec(line);
    if (heading) {
      closeList();
      html.push(`<h2>${inline(heading[1].trim())}</h2>`);
    } else if (item) {
      closeBlock();
      if (!inList) {
        html.push('<ul>');
        inList = true;
      }

      block = { tag: 'li', lines: [item[1].trim()] };
    } else if (!line.trim()) {
      closeBlock();
    } else if (block) {
      block.lines.push(line.trim());
    } else {
      closeList();
      block = { tag: 'p', lines: [line.trim()] };
    }
  }

  closeList();

  return html.join('\n');
}

/** Runs in the page, before its content, so the first paint has the right look. */
const APPLY_LOOK = `
const params = new URLSearchParams(location.search);
const font = params.get('font');
document.body.dataset.font = ${JSON.stringify(FONT_CHOICES)}.includes(font) ? font : '${DEFAULT_FONT_CHOICE}';
document.body.classList.toggle('light-mode', params.get('mode') !== 'dark');
`;

const page = (markdown, stylesheets) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Aether Rising Idle: changelog</title>
${stylesheets.map((href) => `<link rel="stylesheet" href="${href}">`).join('\n')}
</head>
<body>
<script>${APPLY_LOOK}</script>
<main class="changelog-page">
<h1>Changelog</h1>
${render(markdown)}
</main>
</body>
</html>
`;

export function changelogPage() {
  let base = '/';

  return {
    name: 'changelog-page',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      base = config.base;
    },
    buildStart() {
      this.addWatchFile(SOURCE);
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const stylesheets = Object.keys(bundle).filter((name) => name.endsWith('.css')).map((name) => base + name);
        if (stylesheets.length === 0) {
          throw new Error('No stylesheet in the bundle for changelog.html to link.');
        }
        this.emitFile({ type: 'asset', fileName: 'changelog.html', source: page(readFileSync(SOURCE, 'utf8'), stylesheets) });
      },
    },
  };
}
