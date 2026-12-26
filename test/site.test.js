import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { site } from '../site/build.js';
import { ALSO } from '../site/names.js';
import { broken, current, likeness, locked } from '../site/lock.js';

const SITE_FOLDER = new URL('../site/', import.meta.url);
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
      if (/^(style\.css|favicon\.svg|fonts\/.+)$/.test(to)) {
        if (!existsSync(new URL(to, SITE_FOLDER))) bad.push(`${from}: ${link}`);
        continue;
      }
      if (!files.has(to) || (url.hash && !ids.get(to).includes(decodeURIComponent(url.hash.slice(1))))) bad.push(`${from}: ${link}`);
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(count > 10000);
});

test('the pages load nothing from other sites', () => {
  const css = readFileSync(new URL('style.css', SITE_FOLDER), 'utf8');
  const loads = [...files].filter(([f]) => f.endsWith('.html')).flatMap(([f, html]) =>
    [...html.matchAll(/<link rel="(?!canonical)[^>]*href="([^"]+)"|<(?:script|img|iframe)[^>]*src="([^"]+)"/g)].map(m => `${f}: ${m[1] ?? m[2]}`));
  assert.ok(loads.length > files.size);
  // The page for wrong addresses can open at any depth, so its links are whole addresses of this site.
  // The icons are drawings inside the styles. The w3.org address in them is the name of the SVG format, and nothing is loaded from it.
  const own = ['https://cherkva.org/typikon/', "xmlns='http://www.w3.org/2000/svg'"];
  assert.deepEqual([...loads, css].filter(s => /(https?:)?\/\//.test(own.reduce((t, o) => t.replaceAll(o, ''), s))), []);
});

test('the only file from outside this repository is the calendar, and it is there for the days', () => {
  const scripts = new Map([...files].filter(([f]) => f.endsWith('.html')).map(([f, html]) => [f, [...html.matchAll(/<script defer src="([^"]+)"/g)].map(m => m[1])]));
  const wrong = [...scripts].filter(([f, list]) => {
    const root = '../'.repeat(f.split('/').length - 1) || './';
    return list.length && list.join() !== `/calendar/bg-orthodox-calendar.js,${root}script.js`;
  });
  assert.deepEqual(wrong, []);
  assert.ok(existsSync(new URL('script.js', SITE_FOLDER)));
  const dated = [...scripts].filter(([, list]) => list.length).map(([f]) => f);
  for (const f of ['index.html', 'may/21/index.html', 'triodion/great-friday/index.html', 'pentecostarion/pascha/index.html']) assert.ok(dated.includes(f), f);
  for (const f of ['may/index.html', 'general/weekdays/index.html', 'appendix/1/index.html', 'page/64/index.html']) assert.ok(!dated.includes(f), f);
});

test('the front page finds a day by the names that people use', () => {
  const home = files.get('index.html');
  for (const [slug, name] of Object.entries(ALSO)) assert.ok(home.includes(`<li data-also="${name}"><a href="./${slug}/">`), slug);
});

test('a printed case is a heading, and its words stay as they are', () => {
  const headings = f => [...files.get(f).matchAll(/<span class="case" role="heading" aria-level="(\d)">([\s\S]*?)<\/span>(?=[^<]|<\/p>|<sup|<em>|<a )/g)].map(m => [+m[1], m[2].replace(/<[^>]+>/g, '')]);
  const may = headings('may/21/index.html');
  assert.deepEqual(may[2], [2, '3. КОГАТО 21 МАЙ СЕ СЛУЧИ В ДЕЛНИЧНИ ДНИ (до Отдание на Пасха),']);
  assert.match(files.get('may/21/index.html').replace(/<[^>]+>/g, ''), /\(до Отдание на Пасха\), редът е следният:/);
  // Case 1 of part II is one level below the part.
  assert.deepEqual(headings('may/2/index.html').filter(([, text]) => /^II?\. /.test(text)).map(([level]) => level), [2, 2]);
  assert.ok(headings('may/2/index.html').some(([level, text]) => level === 3 && text.startsWith('1. ')));
  const all = [...files.keys()].filter(f => f.endsWith('.html')).reduce((n, f) => n + files.get(f).split('class="case"').length - 1, 0);
  assert.ok(all > 250, `${all} cases`);
});

test('a page of the text says how it was read, and a long one leads back to its list', () => {
  const texts = [...files].filter(([, html]) => html.split('<div class="body">')[1]?.includes('class="par"'));
  assert.ok(texts.length > 130);
  assert.deepEqual(texts.filter(([, html]) => !html.includes('<p class="made">Текстът е разчетен с изкуствен интелект')).map(([f]) => f), []);
  assert.deepEqual(texts.filter(([, html]) => html.includes('class="toc"') !== html.includes('class="back" href="#contents"')).map(([f]) => f), []);
});

test('from a printed page one can go to the pages beside it', () => {
  const beside = n => [...files.get(`page/${n}/index.html`).matchAll(/<a rel="(prev|next)" href="\.\.\/\.\.\/page\/(\d+)\/"/g)].map(m => +m[2]);
  assert.deepEqual([beside(1), beside(3), beside(64), beside(151), beside(521)], [[3], [1, 5], [63, 65], [150, 152], [520]]);
});

test('every font in the styles is in the repository, and the other way round', () => {
  const css = readFileSync(new URL('style.css', SITE_FOLDER), 'utf8');
  const used = [...css.matchAll(/url\(fonts\/([^)]+)\)/g)].map(m => m[1]).sort();
  assert.deepEqual(readdirSync(new URL('fonts/', SITE_FOLDER)).sort(), ['OFL.txt', ...used].sort());
});

test('a page asks early for exactly the fonts that it uses', () => {
  const wrong = [...files].filter(([f, html]) => f.endsWith('.html') && html.includes('style.css')
    && (html.match(/rel="preload"/g) ?? []).length !== (/<em>/.test(html) ? 6 : 4));
  assert.deepEqual(wrong.map(([f]) => f), []);
});

test('every page has a title, a text and a sharp picture for sharing, and the picture is in the repository', () => {
  const tag = (html, name) => html.match(new RegExp(`<meta property="${name}" content="([^"]+)">`))?.[1];
  const wrong = [...files].filter(([f, html]) => f.endsWith('.html') && !(tag(html, 'og:title') && tag(html, 'og:description')
    && tag(html, 'og:image') === 'https://cherkva.org/typikon/social/typikon-bg-v2.png'));
  assert.deepEqual(wrong.map(([f]) => f), []);
  const png = readFileSync(new URL('social/typikon-bg-v2.png', SITE_FOLDER)), html = files.get('index.html');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [+tag(html, 'og:image:width'), +tag(html, 'og:image:height')]);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [2400, 1260]); // twice the least that Facebook asks for
  assert.ok(png.length < 600_000, 'too large for WhatsApp');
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
