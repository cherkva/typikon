// Turns pages into HTML. All links between pages are relative, so the site also
// works from another address or from a folder.
import MarkdownIt from 'markdown-it';
import { MARK, plain } from './parse.js';
import { ALSO, FILES, SITE, anchorName, pageName, plainCase, service } from './names.js';

export const MISSING = new Set([2, 4, 6, 10, 64, 412, 498]);
export const LAST_PAGE = 521;

const md = new MarkdownIt({ html: true });
md.renderer.rules.link_open = (tokens, i, options, env, self) => {
  const t = tokens[i], href = t.attrGet('href');
  if (href.startsWith(SITE)) t.attrSet('href', env.root + href.slice(SITE.length));
  return self.renderToken(tokens, i, options);
};
md.renderer.rules.table_open = () => '<div class="table" tabindex="0" role="region" aria-label="Таблица"><table>';
md.renderer.rules.table_close = () => '</table></div>';

const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const rootOf = slug => '../'.repeat(slug ? slug.split('/').length : 0) || './';
const cut = (s, n) => s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n)).replace(/[\s,.:;—-]+$/, '')}…`;
const join = parts => parts.filter(Boolean).join(', ');

// Asked for right after the styles, or the browser would find them only once it has read those.
const FONTS = ['sofia-sans-cyrillic', 'sofia-sans-latin', 'sofia-sans-extra-condensed-cyrillic', 'sofia-sans-extra-condensed-latin'];
const ITALICS = ['sofia-sans-cyrillic-italic', 'sofia-sans-latin-italic'];
const fontsFor = html => html.includes('<em>') ? [...FONTS, ...ITALICS] : FONTS;

// The dates come from the calendar's own file. It is at the same site, outside this repository. Where it is missing, the pages only lack the dates.
const scripts = root => `<script defer src="/calendar/bg-orthodox-calendar.js"></script>
<script defer src="${root}script.js"></script>
`;
const NO_SCRIPT = '<noscript><style>.scripted{display:none!important}</style></noscript>\n';

function shell({ slug, title, description, main, canonical = slug && `${slug}/`, head = '', root = rootOf(slug) }) {
  return `<!DOCTYPE html>
<html lang="bg">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Черква">
<meta property="og:locale" content="bg_BG">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${canonical}">
<meta property="og:image" content="${SITE}social/typikon-bg-v2.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="2400">
<meta property="og:image:height" content="1260">
<meta property="og:image:alt" content="Типик: редът на богослужението за всеки празник и всеки случай. Отворена книга в църковна врата">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${root}style.css">
${fontsFor(main).map(f => `<link rel="preload" href="${root}fonts/${f}.woff2" as="font" type="font/woff2" crossorigin>`).join('\n')}
${head}</head>
<body>
<a class="skip" href="#text">Към текста</a>
<header><div class="in">
  <a class="name i i-book" href="${root}">Типик</a>
  <nav aria-label="Сайт"><a class="i i-calendar" href="https://cherkva.org/calendar/">Календар</a> <a class="i i-church" href="https://cherkva.org/">Черква</a></nav>
</div></header>
${main}
<footer><div class="in">
  <p>Текстът е от „Типик или църковен устав“, второ издание, Синодално издателство, София, 1980. Думите на книгата са запазени, както са отпечатани. Бележките с „ред.“ са добавени тук.</p>
  <p id="made">Текстът е разчетен от сканирано копие с помощта на изкуствен интелект и не е прочетен изцяло от човек. При съмнение вижте печатната книга. За грешка пишете <a href="https://github.com/cherkva/typikon/issues">на страницата на проекта</a>.</p>
  <p>Независим проект, а не официален сайт на Българската православна църква.</p>
</div></footer>
</body>
</html>
`;
}

// One page of the Typikon.
export function renderPage(page, { crumbs, prev, next, list = '' }) {
  const root = rootOf(page.slug), env = { root };
  const name = pageName(page.slug, page.title), full = name === page.title ? name : `${name}: ${page.title}`;
  const used = [];
  const inline = src => md.renderInline(src
    .replace(MARK, (_, n) => `<span class="pg" id="page-${n}"><span class="vh">[стр. </span>${n}<span class="vh">]</span></span>`)
    .replace(/\[\^([^\]]+)\]/g, (_, label) => {
      if (!page.notes.has(label)) throw new Error(`/${page.slug}/: note ${label} is missing`);
      if (used.includes(label)) return noteMark(label, '');
      used.push(label);
      return noteMark(label, ` id="ref-${noteId(label)}"`);
    }), env);
  const noteId = label => label.replace('ред', 'ed');
  // The book's own notes keep their number. Ours are counted on each page as 'ред. 1'.
  const noteName = label => label.startsWith('ред-') ? `ред. ${used.filter(l => l.startsWith('ред-')).indexOf(label) + 1}` : label;
  const noteMark = (label, id) => `<sup${id}><a href="#note-${noteId(label)}"><span class="vh">Бележка </span>${noteName(label)}</a></sup>`;

  // The heading that names the page. On the index of a group it can come after the title of a
  // whole part of the book, such as ВТОРИ ОТДЕЛ.
  const first = page.blocks.findIndex(b => b.type !== 'mark');
  const main = page.front
    ? page.blocks.findIndex(b => b.type === 'heading' && plain(b.src).toLowerCase().includes(page.title.toLowerCase()))
    : page.blocks[first].type === 'heading' ? first : -1;
  const top = main < 0 ? 1 : /^#+/.exec(page.blocks[main].src)[0].length;
  const toc = contents(page);
  // The level of the last heading, and the cases that the next one can belong to: 2-a belongs to 2.
  let above = 1, cases = [];
  const withCase = b => {
    const id = b.ids.find(x => !service(x));
    const [, mark, text] = /^((?:⟦\d+⟧ ?)?)([\s\S]*)$/.exec(b.src);
    const end = toc && id && !page.slug.startsWith('appendix/') ? caseEnd(text) : 0;
    if (!end) return b.src;
    cases = cases.filter(c => id.startsWith(`${c}-`));
    const level = Math.min(6, above + 1 + cases.length);
    cases.push(id);
    return `${mark}<span class="case" role="heading" aria-level="${level}">${text.slice(0, end)}</span>${text.slice(end)}`;
  };
  const html = page.blocks.map((b, i) => {
    const [id, ...more] = b.ids;
    const extra = more.map(x => `<span id="${x}"></span>`).join('');
    const attr = id ? ` id="${id}"` : '';
    if (b.type === 'rule') return '<p class="star" aria-hidden="true">*</p>';
    if (b.type === 'mark') return `<p class="alone">${inline(b.src)}</p>`;
    if (b.type === 'heading') {
      const [, hashes, text] = /^(#+) ([\s\S]*)$/.exec(b.src);
      if (page.front && i !== main) return `<p class="part"${attr}>${extra}${inline(text)}</p>`;
      const level = i === main ? 1 : Math.min(6, Math.max(2, hashes.length - top + 1));
      [above, cases] = [level, []];
      return `<h${level}${attr}>${extra}${inline(text)}</h${level}>`;
    }
    const cite = join([`Типик, ${name}`, (id && anchorName(id)) || `§ ${b.p[0].slice(1)}`]);
    const inner = b.type === 'table' ? md.render(b.src.replace(/\[\^([^\]]+)\]/g, m => inline(m)), env) : `<p>${inline(withCase(b))}</p>`;
    return `<div class="par"${attr}>${extra}${b.p.map(p => `<span id="${p}"></span>`).join('')}<a class="no" href="#${id ?? b.p[0]}" title="${esc(cite)}">§${b.p[0].slice(1)}</a>${inner}</div>`;
  });
  const split = page.front && main < 0 ? html.length : main + 1;
  const head = html.slice(0, split).join('\n') + (main < 0 ? `<h1>${esc(page.front ? page.title : full)}</h1>` : '');
  const body = html.slice(split).join('\n');

  const notes = used.map(label =>
    `<li id="note-${noteId(label)}"><a href="#ref-${noteId(label)}" title="Обратно към текста">${noteName(label)}</a> ${md.renderInline(page.notes.get(label), env)}</li>`);
  const step = (p, rel, arrow) => p ? `<a rel="${rel}" href="${root}${p.slug}/"><span>${arrow}</span> ${esc(label(p))}</a>` : '<span></span>';
  const dated = DATED.has(page.slug.split('/')[0]) && page.slug.includes('/');
  return shell({
    slug: page.slug, title: `${full} | Типик`, head: dated ? NO_SCRIPT + scripts(root) : '',
    description: `${full}. ${cut(plain(page.blocks.find(b => b.type === 'text')?.src ?? 'Типик на Българската православна църква'), 150)}`,
    main: `<main class="in page">
<nav class="crumbs" aria-label="Къде сте"><a href="${root}">Типик</a>${crumbs.map(p => ` <span aria-hidden="true">›</span> <a href="${root}${p.slug}/">${esc(p.title)}</a>`).join('')}</nav>
<article id="text"${toc ? ' class="with-toc"' : ''}>
<div class="head">
${head}
${dated ? '<p class="when scripted"></p>\n' : ''}${body.includes('class="par"') ? '<p class="made">Текстът е разчетен с изкуствен интелект и не е прочетен изцяло от човек. <a href="#made">Повече</a></p>\n' : ''}</div>
${toc}
<div class="body">
${body}
${toc && `<a class="back" href="#contents">${/href="#\d+"/.test(toc) ? 'Към случаите' : 'Към списъка'}</a>\n`}${list}${notes.length ? `<section class="notes"><h2>Бележки</h2>\n<ul>\n${notes.join('\n')}\n</ul></section>` : ''}
</div>
</article>
${prev || next ? `<nav class="step" aria-label="Съседни страници">${step(prev, 'prev', '←')}${step(next, 'next', '→')}</nav>` : ''}
</main>`
  });
}

// The pages of days, which the calendar has dates for.
const DATED = new Set(FILES.filter(f => f.of || /^(triodion|pentecostarion)$/.test(f.slug)).map(f => f.slug));

// Where the printed heading of a case ends inside its paragraph. The book sets it in bold at the start of the text:
// '3. **КОГАТО 21 МАЙ СЕ СЛУЧИ В ПЕТЪК,** редът е следният:'. A short paragraph is a heading as a whole.
// 0 means that the paragraph has no such opening.
function caseEnd(text) {
  const bold = String.raw`\*\*(?:[^*]|\*(?!\*))+\*\*`;
  const item = /^(?:(?:\d+\p{L}?|[IVX]+|\p{L})\\?[.)] )?/u.exec(text)[0].length;
  const first = new RegExp(`^(?:[^*.⟦[]{0,60}[^*.⟦[\\s] )?${bold}`, 'u').exec(text.slice(item));
  if (!first) return text.length < 90 ? text.length : 0;
  let end = item + first[0].length;
  const more = new RegExp(`^,? (?:\\([^)*]*\\),? )?или (?:[^*.\\s]+ ){0,3}${bold}`, 'u');
  for (let m; (m = more.exec(text.slice(end))); ) end += m[0].length;
  return end;
}

const label = page => {
  const name = pageName(page.slug, page.title);
  return name === page.title ? name : `${name}. ${page.title}`;
};

// The list at the top of a page: its cases, each with links to its services.
function contents(page) {
  const top = [], byId = new Map();
  for (const b of page.blocks) for (const id of b.ids) {
    const s = service(id);
    const parent = s ? byId.get(s.of) : [...byId.keys()].filter(k => id.startsWith(`${k}-`)).sort((a, b) => b.length - a.length).map(k => byId.get(k))[0];
    const item = { id, text: s ? s.name : cut(plainCase(caseName(b.src)), 130), service: Boolean(s), items: [] };
    if (!s) byId.set(id, item);
    (parent?.items ?? top).push(item);
  }
  if (top.length < 2 && !top[0]?.items.length) return '';
  const link = i => `<a href="#${i.id}">${esc(i.text)}</a>`;
  const show = items => {
    const services = items.filter(i => i.service), rest = items.filter(i => !i.service);
    return (services.length ? `<p class="services">${services.map(link).join(' ')}</p>` : '') +
      (rest.length ? `<ul>${rest.map(i => `<li>${link(i)}${show(i.items)}</li>`).join('')}</ul>` : '');
  };
  return `<nav class="toc" id="contents" aria-label="На тази страница"><h2>На тази страница</h2>${show(top)}</nav>`;
}

// The opening of a case up to its first full stop, without 'the order is as follows'.
function caseName(src) {
  const text = plain(src);
  const name = text.replace(/,? *(тогава )?(редът|последованието|чинопоследованието)( на службата)? (е|става) (следн|ка(к)?т|същ)[\s\S]*$/i, '')
    .replace(/^(.{40,}?[^\s.]{4,}\.) [\s\S]*$/, '$1').replace(/[,.:;]$/, '');
  return name.length > 5 ? name : text.replace(/[.:]$/, '');
}

const listOf = (pages, root, also = {}) => `<ul class="list">${pages.map(p => {
  const name = pageName(p.slug, p.title);
  return `<li${also[p.slug] ? ` data-also="${also[p.slug]}"` : ''}><a href="${root}${p.slug}/">${name === p.title ? esc(name) : `<b>${esc(name)}</b> ${esc(p.title)}`}</a></li>`;
}).join('')}</ul>`;

export const renderGroup = (page, children, around) =>
  renderPage(page, { crumbs: [], ...around, list: `<div class="group">${listOf(children, rootOf(page.slug))}</div>` });

export function renderHome(pages, childrenOf) {
  const groups = FILES.filter(f => f.slug).map(f => `<section><h2><a href="${f.slug}/">${esc(f.name)}</a></h2>${listOf(childrenOf(f.slug), './', ALSO)}</section>`);
  const jump = FILES.filter(f => DATED.has(f.slug)).map(f => `<a href="${f.slug}/">${esc(f.name)}</a>`);
  return shell({
    slug: '', title: 'Типик на Българската православна църква',
    description: 'Пълният текст на Типика (София, 1980) по дни, случаи и служби, с постоянен адрес за всяко правило.',
    head: NO_SCRIPT + scripts('./'),
    main: `<main class="in home" id="text">
<h1>Типик или църковен устав</h1>
<p class="lead">Редът на богослужението за всеки празник и всеки случай, в който той може да се падне. Всяко правило има свой постоянен адрес, към който може да се сочи.</p>
<p class="made" lang="en">The Typikon is in Bulgarian only. The <a href="https://cherkva.org/calendar/?lang=en">calendar</a> is also in English.</p>
<section class="today scripted" id="today"></section>
<form class="search scripted" id="search" role="search"><label for="q">Намерете ден или празник</label>
<input id="q" type="search" enterkeyhint="go" placeholder="21 май, Никулден, Цветница" aria-describedby="found"></form>
<p class="found scripted" id="found" role="status"></p>
<nav class="months" aria-label="По време от годината">${jump.join(' ')}</nav>
<form id="find" action="page/"><label for="n">Страница от печатната книга</label> <input id="n" name="n" type="number" inputmode="numeric" min="1" max="${LAST_PAGE}" required> <button>Отвори</button></form>
<div class="groups">
<section><h2>Начало на книгата</h2>${listOf(['title-page', 'preface', 'contents'].map(s => pages.get(s)), './')}</section>
${groups.join('\n')}
</div>
</main>`
  });
}

// /page/151/ opens the place where printed page 151 begins. Where several sections
// begin on one page, it lists them.
export function renderPrinted(n, places, pages) {
  const slug = `page/${n}`, root = rootOf(slug);
  const href = p => `${root}${p.slug}/${p.id ? `#${p.id}` : ''}`;
  const beside = by => { let x = n + by; while (MISSING.has(x)) x += by; return x > 0 && x <= LAST_PAGE ? x : 0; };
  const link = (x, rel, text) => x ? `<a rel="${rel}" href="${root}page/${x}/">${text}</a>` : '<span></span>';
  const [before, after] = [beside(-1), beside(1)];
  const [one] = places ?? [];
  const what = !places ? '<p>Тази страница не е в сканираното копие.</p>' : `<p>На тази страница от печатната книга са:</p>
<ul class="list">${places.map((p, i) => `<li><a href="${href(p)}">${esc(label(pages.get(p.slug)))}</a>${p.id && i === 0 && places.length > 1 ? ' (продължение)' : ''}</li>`).join('')}</ul>`;
  const go = places?.length === 1 ? `<meta http-equiv="refresh" content="0; url=${href(one)}">\n` : '';
  return shell({
    slug, title: `Стр. ${n} | Типик`, description: `Страница ${n} от печатния Типик (София, 1980).`,
    canonical: go ? `${one.slug}/` : `${slug}/`, head: go,
    main: `<main class="in printed" id="text"><h1>Страница ${n}</h1>\n${what}
<nav class="step" aria-label="Съседни страници">${link(before, 'prev', `<span>←</span> Страница ${before}`)}${link(after, 'next', `<span>→</span> Страница ${after}`)}</nav></main>`
  });
}

export function renderPrintedIndex() {
  const all = Array.from({ length: LAST_PAGE }, (_, i) => i + 1).filter(n => !MISSING.has(n));
  return shell({
    slug: 'page', title: 'По страници | Типик', description: 'Типикът по страниците на печатната книга (София, 1980).',
    main: `<main class="in printed" id="text"><h1>По страниците на печатната книга</h1>\n<p class="numbers">${all.map(n => `<a href="${n}/">${n}</a>`).join(' ')}</p></main>`
  });
}

export const renderMissing = () => shell({
  slug: '', title: 'Няма такава страница | Типик', description: 'Няма такава страница.', root: SITE, canonical: '',
  main: `<main class="in printed" id="text"><h1>Няма такава страница</h1>
<p>Типикът няма отделен раздел за всеки ден. За останалите дни важат <a href="${SITE}general/">общите указания</a>. Всички раздели са <a href="${SITE}">на началната страница</a>.</p></main>`
});
