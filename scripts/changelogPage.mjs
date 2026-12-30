/**
 * Emits `changelog.html` next to the built game, rendered from `CHANGELOG.md`.
 * The Markdown file is the only source; it supports what its header lists.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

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

const page = (markdown) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Aether Rising Idle: changelog</title>
<style>
body { font-family: system-ui, sans-serif; max-width: 80ch; margin: 0 auto; padding: 1rem; }
</style>
</head>
<body>
<h1>Changelog</h1>
${render(markdown)}
</body>
</html>
`;

export function changelogPage() {
  return {
    name: 'changelog-page',
    apply: 'build',
    buildStart() {
      this.addWatchFile(SOURCE);
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'changelog.html', source: page(readFileSync(SOURCE, 'utf8')) });
    },
  };
}
