import { test } from 'node:test';
import assert from 'node:assert/strict';
import { site } from '../site/build.js';
import { broken, current, likeness, locked } from '../site/lock.js';

const files = site();
const ids = new Map([...files].filter(([f]) => f.endsWith('.html')).map(([f, html]) => [f, [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1])]));

test('every link inside the site opens an existing page and place', () => {
  const bad = [];
  let count = 0;
  for (const [from, html] of files) {
    if (!from.endsWith('.html')) continue;
    for (const [, link] of html.matchAll(/(?:href="|content="0; url=)([^"]*)"/g)) {
      const url = new URL(link, `https://cherkva.org/typikon/${from.replace(/index\.html$/, '')}`);
      if (url.origin !== 'https://cherkva.org' || !url.pathname.startsWith('/typikon/')) continue;
      count++;
      const path = url.pathname.slice('/typikon/'.length);
      const to = !path || path.endsWith('/') ? `${path}index.html` : path;
      if (to === 'style.css' || to === 'favicon.svg') continue;
      if (!files.has(to) || (url.hash && !ids.get(to).includes(decodeURIComponent(url.hash.slice(1))))) bad.push(`${from}: ${link}`);
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(count > 10000);
});

test('no page uses an id twice', () => {
  assert.deepEqual([...ids].filter(([, list]) => new Set(list).size < list.length).map(([f]) => f), []);
});

test('no Markdown is left in the pages', () => {
  const bad = [...files].filter(([f, html]) => f.endsWith('.html') && /\*\*|⟦|\[\^|\]\(|<!-- [/#]/.test(html));
  assert.deepEqual(bad.map(([f]) => f), []);
});

test('published addresses still open the same text', () => {
  const now = current(), before = locked();
  assert.deepEqual(broken(before, now), [], 'see "Addresses" in README.md');
  assert.deepEqual([...now.keys()].filter(a => !before.has(a)), [], 'new addresses: run npm run lock');
});

test('a corrected word is the same text, another paragraph is not', () => {
  assert.ok(likeness('Когато празникът се случи в неделя', 'Когато празника се случи в неделя') > 0.9);
  assert.ok(likeness('На вечернята. Стихири на празника', 'Антифони и входно на Пасха') < 0.4);
});
