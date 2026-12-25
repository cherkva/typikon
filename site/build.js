// Writes the site to _site/.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { addresses, load, printedPages } from './parse.js';
import { LAST_PAGE, MISSING, renderGroup, renderHome, renderMissing, renderPage, renderPrinted, renderPrintedIndex } from './render.js';

const here = fileURLToPath(new URL('.', import.meta.url));

export function site(root = resolve(here, '..')) {
  const pages = load(root), files = new Map();
  const childrenOf = group => [...pages.values()].filter(p => p.slug.startsWith(`${group}/`));
  const book = [...pages.values()].filter(p => p.slug.includes('/') || !p.front);
  book.forEach((page, i) => {
    const group = pages.get(page.slug.split('/')[0]);
    files.set(`${page.slug}/index.html`, renderPage(page, { crumbs: group === page ? [] : [group], prev: book[i - 1], next: book[i + 1] }));
  });
  for (const page of pages.values()) {
    if (page.front) files.set(`${page.slug}/index.html`, renderGroup(page, childrenOf(page.slug), {}));
  }
  const printed = printedPages(pages);
  for (let n = 1; n <= LAST_PAGE; n++) {
    if (printed.has(n) === MISSING.has(n)) throw new Error(`printed page ${n} is ${printed.has(n) ? 'not missing' : 'missing'}`);
    files.set(`page/${n}/index.html`, renderPrinted(n, printed.get(n), pages));
  }
  files.set('page/index.html', renderPrintedIndex());
  files.set('index.html', renderHome(pages, childrenOf));
  files.set('404.html', renderMissing());
  files.set('addresses.txt', [...addresses(pages).keys()].join('\n') + '\n');
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = resolve(here, '../_site');
  rmSync(out, { recursive: true, force: true });
  const files = site();
  for (const [name, text] of files) {
    mkdirSync(join(out, name, '..'), { recursive: true });
    writeFileSync(join(out, name), text);
  }
  for (const f of ['style.css', 'script.js', 'favicon.svg', 'fonts', 'social']) cpSync(join(here, f), join(out, f), { recursive: true });
  console.log(`${files.size} files in ${out}`);
}
